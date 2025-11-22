// DOM elements
const addLinkForm = document.getElementById('addLinkForm');
const linksTable = document.getElementById('linksTable');
const linksTableBody = document.getElementById('linksTableBody');
const loading = document.getElementById('loading');
const emptyMessage = document.getElementById('emptyMessage');
const messageDiv = document.getElementById('message');

// Load links when page loads
document.addEventListener('DOMContentLoaded', loadLinks);

// Add new link
addLinkForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const url = document.getElementById('url').value;
    const customCode = document.getElementById('customCode').value;
    const submitBtn = document.getElementById('submitBtn');
    
    // Show loading state
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating...';
    clearMessage();
    
    try {
        const response = await fetch('/api/links', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                url: url,
                customCode: customCode || undefined
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage('Short link created successfully!', 'success');
            addLinkForm.reset();
            loadLinks(); // Refresh the table
        } else {
            showMessage(data.error || 'Error creating link', 'error');
        }
    } catch (error) {
        showMessage('Network error: ' + error.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Short Link';
    }
});

// Load all links
async function loadLinks() {
    try {
        const response = await fetch('/api/links');
        const links = await response.json();
        
        loading.style.display = 'none';
        
        if (links.length === 0) {
            emptyMessage.style.display = 'block';
            linksTable.style.display = 'none';
        } else {
            emptyMessage.style.display = 'none';
            linksTable.style.display = 'table';
            renderLinks(links);
        }
    } catch (error) {
        loading.innerHTML = 'Error loading links';
        console.error('Error loading links:', error);
    }
}

// Render links in table
function renderLinks(links) {
    linksTableBody.innerHTML = '';
    
    links.forEach(link => {
        const row = document.createElement('tr');
        
        const shortUrl = `${window.location.origin}/${link.short_code}`;
        const lastClicked = link.last_clicked 
            ? new Date(link.last_clicked).toLocaleString()
            : 'Never';
        
        row.innerHTML = `
            <td>
                <strong>${link.short_code}</strong><br>
                <small><a href="${shortUrl}" target="_blank">${shortUrl}</a></small>
            </td>
            <td class="url-cell" title="${link.target_url}">${link.target_url}</td>
            <td>${link.clicks}</td>
            <td>${lastClicked}</td>
            <td class="actions">
                <button class="btn-copy" onclick="copyToClipboard('${shortUrl}')">Copy</button>
                <button class="btn-delete" onclick="deleteLink('${link.short_code}')">Delete</button>
                <button onclick="viewStats('${link.short_code}')">Stats</button>
            </td>
        `;
        
        linksTableBody.appendChild(row);
    });
}

// Copy to clipboard
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showMessage('Copied to clipboard!', 'success');
    } catch (err) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showMessage('Copied to clipboard!', 'success');
    }
}

// Delete link
async function deleteLink(shortCode) {
    if (!confirm('Are you sure you want to delete this link?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/links/${shortCode}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showMessage('Link deleted successfully!', 'success');
            loadLinks(); // Refresh the table
        } else {
            const data = await response.json();
            showMessage(data.error || 'Error deleting link', 'error');
        }
    } catch (error) {
        showMessage('Network error: ' + error.message, 'error');
    }
}

// View stats (placeholder for now)
function viewStats(shortCode) {
    window.open(`/code/${shortCode}`, '_blank');
}

// Show message
function showMessage(text, type) {
    messageDiv.textContent = text;
    messageDiv.className = type;
    messageDiv.style.display = 'block';
    
    // Auto-hide success messages after 3 seconds
    if (type === 'success') {
        setTimeout(clearMessage, 3000);
    }
}

// Clear message
function clearMessage() {
    messageDiv.style.display = 'none';
    messageDiv.textContent = '';
}