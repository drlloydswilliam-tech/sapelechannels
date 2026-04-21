// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

class ApiService {
  constructor() {
    this.token = localStorage.getItem('token');
  }

  setToken(token) {
    this.token = token;
    localStorage.setItem('token', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('token');
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        method: options.method || 'GET',
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || error.errors?.join(', ') || 'Request failed');
      }

      return await response.json();
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  getAllPosts(limit = 50) {
    return this.request(`/posts?limit=${limit}`);
  }

  likePost(id) {
    return this.request(`/posts/${id}/like`, { method: 'POST' });
  }

  addComment(postId, text) {
    return this.request(`/posts/${postId}/comment`, {
      method: 'POST',
      body: { text },
    });
  }

  getCurrentUser() {
    return this.request('/users/profile');
  }
}

const apiService = new ApiService();
let currentUser = { username: 'Guest' };
let posts = [];

// Format date
function formatFullDate(isoString) {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}) + ", " + 
           d.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'});
}

// Render posts from API
async function renderPosts() {
  const container = document.getElementById("postsContainer");
  container.innerHTML = "<p style='text-align:center; color: #94a3b8;'>Loading posts...</p>";

  try {
    const response = await apiService.getAllPosts(50);
    posts = response.posts || [];

    container.innerHTML = "";

    if (posts.length === 0) {
      container.innerHTML = "<p style='text-align:center; color: #94a3b8;'>No posts yet. Be the first to share!</p>";
      return;
    }

    posts.forEach((p, index) => {
      const displayComments = (p.comments || []).slice(-4);
      const hasMore = (p.comments || []).length > 4;

      const postDiv = document.createElement("div");
      postDiv.className = "post-card";
      
      postDiv.innerHTML = `
        <div class="post-header">
          <div class="avatar-circle"></div>
          <div class="admin-info">
            <span class="name">${p.authorName || 'Sapele Aproko'}</span>
            <span class="time">${formatFullDate(p.createdAt)}</span>
          </div>
        </div>
        <div class="post-content ${p.content.length > 200 ? 'truncated' : ''}" id="text-${index}">${p.content}</div>
        ${p.content.length > 200 ? `<div class="read-more-btn" onclick="toggleReadMore(${index})">Read More...</div>` : ''}
        ${p.mediaUrls && p.mediaUrls.length > 0 ? `<img src="${p.mediaUrls[0]}" class="post-img" onerror="this.style.display='none'">` : ""}
        <div class="post-actions">
          <button class="action-btn" onclick="likePost('${p.id}', ${index})">
            👍 Like (${p.likes || 0})
          </button>
          <button class="action-btn" onclick="openCommentModal(${index})">
            💬 Comments (${(p.comments || []).length})
          </button>
        </div>
        <div class="comment-list">
          ${hasMore ? `<span class="view-all-comments" onclick="openCommentModal(${index})">View all comments...</span>` : ''}
          ${displayComments.map((c, ci) => `<div class="comment-item"><strong>${c.userName}:</strong> ${c.text}</div>`).join('')}
        </div>
        <div class="comment-input-area">
          <input type="text" id="input-${index}" placeholder="Write a comment...">
          <button class="logout-btn" style="padding: 5px 12px; font-size:12px;" onclick="addComment('${p.id}', ${index})">Send</button>
        </div>
      `;
      container.appendChild(postDiv);
    });
  } catch (error) {
    container.innerHTML = `<p style='text-align:center; color: #f87171;'>Error loading posts: ${error.message}</p>`;
  }
}

// Load current user
async function loadCurrentUser() {
  try {
    const response = await apiService.getCurrentUser();
    currentUser = response.user;
  } catch (error) {
    console.log('User not logged in or token expired');
    // Check if token exists, if not redirect to login
    if (!apiService.token) {
      setTimeout(() => {
        window.location.href = 'signin.html';
      }, 1000);
    }
  }
}

// SUBSCRIPTION LOGIC
function renewSubscription() {
    alert("Redirecting to payment gateway... Select your preferred plan.");
    window.location.href = "join.html";
}

// Comment Modal
function openCommentModal(index) {
    const modal = document.getElementById("commentModal");
    const list = document.getElementById("fullCommentList");
    const p = posts[index];
    list.innerHTML = (p.comments || []).map(c => `
        <div class="comment-item" style="background: rgba(255,255,255,0.08);">
            <strong>${c.userName}:</strong> ${c.text}
        </div>
    `).join('');
    modal.style.display = "flex";
}

function closeModal() { 
    document.getElementById("commentModal").style.display = "none"; 
}

// Toggle read more
function toggleReadMore(index) {
    const textEl = document.getElementById(`text-${index}`);
    const isTruncated = textEl.classList.toggle('truncated');
    event.target.innerText = isTruncated ? "Read More..." : "Show Less";
}

// Like post
async function likePost(postId, index) {
    try {
        const response = await apiService.likePost(postId);
        posts[index] = response.post;
        renderPosts();
    } catch (error) {
        alert('Error liking post: ' + error.message);
    }
}

// Add comment
async function addComment(postId, index) {
    const input = document.getElementById(`input-${index}`);
    const text = input.value.trim();
    
    if (!text) return;
    
    try {
        const response = await apiService.addComment(postId, text);
        posts[index] = response.post;
        input.value = "";
        renderPosts();
    } catch (error) {
        alert('Error adding comment: ' + error.message);
    }
}

// Logout
function logout() {
    apiService.clearToken();
    window.location.href = "index.html";
}

// Initial load
window.addEventListener('load', () => {
    if (!apiService.token) {
        window.location.href = 'signin.html';
        return;
    }
    loadCurrentUser();
    renderPosts();
});

// Update online users count
setInterval(() => {
    document.getElementById("onlineUsers").innerText = 140 + Math.floor(Math.random()*25);
}, 4000);
