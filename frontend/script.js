// Fake News Detection System - Frontend JavaScript

class FakeNewsDetector {
    constructor() {
        this.apiBase = window.API_BASE_URL || 'http://127.0.0.1:5000';
        this.isAdminLoggedIn = false;
        this.predictionHistory = [];
        this.feedbackData = { correct: 0, incorrect: 0 };
        this.totalPredictions = 0;
        this.notifications = [];
        this.isDarkMode = false;
        this.lastPrediction = null;

        this.initializeEventListeners();
        this.loadStoredData();
        this.initializeTheme();
        this.updateWelcomeStats();
    }

    initializeEventListeners() {
        document.querySelectorAll('.tab').forEach((tab) => {
            tab.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        document.getElementById('analyzeTextBtn').addEventListener('click', () => this.analyzeText());
        document.getElementById('fileInput').addEventListener('change', (e) => this.handleFileUpload(e));
        document.getElementById('analyzeFileBtn').addEventListener('click', () => this.analyzeFile());

        document.getElementById('correctBtn').addEventListener('click', () => this.handleFeedback(true));
        document.getElementById('incorrectBtn').addEventListener('click', () => this.handleFeedback(false));
        document.getElementById('submitFeedbackBtn').addEventListener('click', () => this.submitFeedbackCorrection());

        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        document.getElementById('notificationsBtn').addEventListener('click', () => this.toggleNotifications());
        document.getElementById('clearNotifications').addEventListener('click', () => this.clearNotifications());
        document.getElementById('clearBtn').addEventListener('click', () => this.clearAll());
        document.getElementById('helpBtn').addEventListener('click', () => this.showHelpModal());
        document.getElementById('closeHelpModal').addEventListener('click', () => this.hideHelpModal());

        document.getElementById('adminLoginBtn').addEventListener('click', () => this.showAdminModal());
        document.getElementById('closeModal').addEventListener('click', () => this.hideAdminModal());
        document.getElementById('adminLoginForm').addEventListener('submit', (e) => this.handleAdminLogin(e));
        document.getElementById('dashboardBtn').addEventListener('click', () => this.toggleDashboard());

        document.getElementById('adminModal').addEventListener('click', (e) => {
            if (e.target.id === 'adminModal') {
                this.hideAdminModal();
            }
        });

        const fileUploadLabel = document.querySelector('.file-upload-label');
        fileUploadLabel.addEventListener('dragover', (e) => {
            e.preventDefault();
            fileUploadLabel.style.background = 'rgba(102, 126, 234, 0.2)';
        });

        fileUploadLabel.addEventListener('dragleave', (e) => {
            e.preventDefault();
            fileUploadLabel.style.background = 'rgba(102, 126, 234, 0.05)';
        });

        fileUploadLabel.addEventListener('drop', (e) => {
            e.preventDefault();
            fileUploadLabel.style.background = 'rgba(102, 126, 234, 0.05)';
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                document.getElementById('fileInput').files = files;
                this.handleFileUpload({ target: { files } });
            }
        });
    }

    switchTab(tabName) {
        document.querySelectorAll('.tab').forEach((tab) => tab.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.remove('active'));
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`${tabName}-panel`).classList.add('active');
    }

    async analyzeText() {
        const newsText = document.getElementById('newsText').value.trim();
        if (!newsText) {
            this.showToast('Input Required', 'Please enter some text to analyze.', 'warning');
            return;
        }
        await this.handleAnalysis(newsText);
    }

    handleFileUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const allowedTypes = ['text/plain', 'text/csv'];
        if (!allowedTypes.includes(file.type)) {
            this.showToast('Invalid File', 'Please upload a .txt or .csv file.', 'warning');
            return;
        }

        const fileInfo = document.getElementById('fileInfo');
        fileInfo.innerHTML = `
            <strong>Selected file:</strong> ${file.name}<br>
            <strong>Size:</strong> ${(file.size / 1024).toFixed(2)} KB<br>
            <strong>Type:</strong> ${file.type}
        `;

        document.getElementById('analyzeFileBtn').disabled = false;
    }

    async analyzeFile() {
        const fileInput = document.getElementById('fileInput');
        const file = fileInput.files[0];

        if (!file) {
            this.showToast('File Required', 'Please select a file before analyzing.', 'warning');
            return;
        }

        try {
            const text = await this.readFileContent(file);
            await this.handleAnalysis(text);
        } catch (error) {
            console.error('Error analyzing file:', error);
            this.showToast('Analysis Failed', 'Could not read the selected file.', 'error');
        }
    }

    async handleAnalysis(text) {
        this.showLoading();
        this.resetFeedbackUI();

        try {
            const apiResult = await this.requestPrediction(text);
            const normalizedResult = this.formatResult(apiResult, text);
            this.displayResult(normalizedResult);
            this.totalPredictions += 1;
            this.updateWelcomeStats();
            this.saveData();

            this.addNotification(
                'Analysis Complete',
                `Predicted: ${normalizedResult.prediction} (${normalizedResult.confidence}% confidence)`,
                'success',
            );
        } catch (error) {
            console.error('Error analyzing text:', error);
            this.showToast('Analysis Failed', error.message || 'Unable to analyze this text.', 'error');
            this.addNotification('Analysis Failed', error.message || 'Backend error during analysis.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async requestPrediction(text) {
        const response = await fetch(`${this.apiBase}/predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        });

        if (!response.ok) {
            const errorPayload = await response.json().catch(() => ({}));
            throw new Error(errorPayload.error || 'Prediction request failed.');
        }

        return response.json();
    }

    formatResult(apiResult, sourceText) {
        const rawConfidence = typeof apiResult.confidence === 'number' ? apiResult.confidence : 0;
        const confidencePercent = rawConfidence <= 1 ? rawConfidence * 100 : rawConfidence;
        const snippet = sourceText.substring(0, 200) + (sourceText.length > 200 ? '...' : '');

        return {
            prediction: apiResult.label,
            confidence: Math.round(confidencePercent),
            text: snippet,
            rawText: sourceText,
        };
    }

    displayResult(result) {
        const resultsSection = document.getElementById('resultsSection');
        const predictionResult = document.getElementById('predictionResult');

        const isFake = result.prediction === 'Fake';
        const badgeClass = isFake ? 'fake' : 'real';

        predictionResult.innerHTML = `
            <div class="prediction-badge ${badgeClass}">
                ${result.prediction}
            </div>
            <div class="confidence-text">
                Confidence: ${result.confidence}%
            </div>
            <div class="confidence-bar">
                <div class="confidence-fill ${badgeClass}" style="width: ${result.confidence}%"></div>
            </div>
            <div class="text-muted">
                <small>Analyzed text: "${result.text}"</small>
            </div>
        `;

        resultsSection.style.display = 'block';
        resultsSection.scrollIntoView({ behavior: 'smooth' });

        const historyEntry = {
            prediction: result.prediction,
            confidence: result.confidence,
            text: result.text,
            timestamp: new Date().toISOString(),
            feedback: null,
        };

        this.predictionHistory.unshift(historyEntry);
        if (this.predictionHistory.length > 50) {
            this.predictionHistory = this.predictionHistory.slice(0, 50);
        }

        this.lastPrediction = { ...result, historyEntry };
    }

    resetFeedbackUI() {
        this.hideCorrectionForm();
        this.setFeedbackStatus('');
    }

    handleFeedback(isCorrect) {
        if (!this.lastPrediction) {
            this.showToast('Analyze First', 'Run an analysis before providing feedback.', 'warning');
            return;
        }

        if (isCorrect) {
            this.submitFeedback(this.lastPrediction.prediction);
        } else {
            this.showCorrectionForm();
        }
    }

    showCorrectionForm() {
        document.getElementById('feedbackCorrection').classList.remove('hidden');
        document.getElementById('actualLabel').value = '';
    }

    hideCorrectionForm() {
        document.getElementById('feedbackCorrection').classList.add('hidden');
    }

    async submitFeedbackCorrection() {
        if (!this.lastPrediction) {
            this.showToast('No Prediction', 'Analyze news before sending feedback.', 'warning');
            return;
        }

        const actualLabel = document.getElementById('actualLabel').value;
        if (!actualLabel) {
            this.showToast('Select Label', 'Please select the actual label before submitting.', 'warning');
            return;
        }

        await this.submitFeedback(actualLabel);
        this.hideCorrectionForm();
    }

    async submitFeedback(userLabel) {
        if (!this.lastPrediction) return;

        try {
            const response = await fetch(`${this.apiBase}/feedback`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: this.lastPrediction.rawText,
                    prediction: this.lastPrediction.prediction,
                    user_label: userLabel,
                }),
            });

            if (!response.ok) {
                const errorPayload = await response.json().catch(() => ({}));
                throw new Error(errorPayload.error || 'Failed to save feedback.');
            }

            const wasCorrect = userLabel === this.lastPrediction.prediction;
            this.lastPrediction.historyEntry.feedback = wasCorrect ? 'correct' : 'incorrect';
            if (wasCorrect) {
                this.feedbackData.correct += 1;
            } else {
                this.feedbackData.incorrect += 1;
            }

            this.setFeedbackStatus('Thank you for your feedback!', true);
            this.addNotification(
                'Feedback Received',
                wasCorrect ? 'Prediction confirmed by user.' : 'User provided corrected label.',
                'success',
            );

            this.saveData();
            this.updateWelcomeStats();
            this.updateDashboard();
        } catch (error) {
            console.error('Error saving feedback:', error);
            this.setFeedbackStatus(error.message || 'Failed to save feedback.', false);
            this.showToast('Feedback Error', error.message || 'Could not save feedback.', 'error');
        }
    }

    setFeedbackStatus(message, isSuccess = true) {
        const statusEl = document.getElementById('feedbackStatus');
        statusEl.textContent = message;
        statusEl.className = `feedback-status ${isSuccess ? 'success' : 'error'}`;
    }

    readFileContent(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(e);
            reader.readAsText(file);
        });
    }

    showAdminModal() {
        document.getElementById('adminModal').style.display = 'flex';
    }

    hideAdminModal() {
        document.getElementById('adminModal').style.display = 'none';
        document.getElementById('adminLoginForm').reset();
    }

    handleAdminLogin(event) {
        event.preventDefault();
        const username = document.getElementById('adminUsername').value;
        const password = document.getElementById('adminPassword').value;

        if (username === 'admin' && password === 'admin123') {
            this.isAdminLoggedIn = true;
            this.hideAdminModal();
            this.updateAdminUI();
            this.showToast('Welcome!', 'Admin login successful.', 'success');
        } else {
            this.showToast('Invalid Credentials', 'Try admin / admin123 for the demo.', 'error');
        }
    }

    updateAdminUI() {
        document.getElementById('adminLoginBtn').style.display = 'none';
        document.getElementById('dashboardBtn').style.display = 'inline-flex';
    }

    toggleDashboard() {
        const dashboardSection = document.getElementById('dashboardSection');
        const isVisible = dashboardSection.style.display !== 'none';
        dashboardSection.style.display = isVisible ? 'none' : 'block';
        if (!isVisible) {
            this.updateDashboard();
        }
    }

    updateDashboard() {
        if (!this.isAdminLoggedIn) return;

        const totalFeedback = this.feedbackData.correct + this.feedbackData.incorrect;
        const accuracy = totalFeedback > 0 ? (this.feedbackData.correct / totalFeedback) * 100 : 85.2;

        document.getElementById('accuracyValue').textContent = `${accuracy.toFixed(1)}%`;
        document.getElementById('totalPredictions').textContent = this.totalPredictions.toLocaleString();

        const positivePercentage = totalFeedback > 0 ? (this.feedbackData.correct / totalFeedback) * 100 : 89;
        const negativePercentage = totalFeedback > 0 ? (this.feedbackData.incorrect / totalFeedback) * 100 : 11;

        document.getElementById('positiveFeedback').textContent = `${positivePercentage.toFixed(1)}%`;
        document.getElementById('negativeFeedback').textContent = `${negativePercentage.toFixed(1)}%`;

        this.updateRecentActivity();
    }

    updateRecentActivity() {
        const recentActivity = document.getElementById('recentActivity');
        const recentPredictions = this.predictionHistory.slice(0, 10);

        if (recentPredictions.length === 0) {
            recentActivity.innerHTML = '<p class="text-muted">No recent activity</p>';
            return;
        }

        recentActivity.innerHTML = recentPredictions
            .map((prediction) => {
                const time = new Date(prediction.timestamp).toLocaleString();
                const feedbackIcon = prediction.feedback
                    ? prediction.feedback === 'correct'
                        ? '✅'
                        : '❌'
                    : '⏳';

                return `
                <div class="activity-item">
                    <div>
                        <strong>${prediction.prediction}</strong> (${prediction.confidence}%)
                        <br><small>${prediction.text}</small>
                    </div>
                    <div class="activity-time">
                        ${feedbackIcon} ${time}
                    </div>
                </div>
            `;
            })
            .join('');
    }

    showLoading() {
        document.getElementById('loadingOverlay').style.display = 'flex';
    }

    hideLoading() {
        document.getElementById('loadingOverlay').style.display = 'none';
    }

    saveData() {
        const data = {
            predictionHistory: this.predictionHistory,
            feedbackData: this.feedbackData,
            totalPredictions: this.totalPredictions,
            isAdminLoggedIn: this.isAdminLoggedIn,
            notifications: this.notifications,
            isDarkMode: this.isDarkMode,
        };
        localStorage.setItem('fakeNewsDetector', JSON.stringify(data));
    }

    loadStoredData() {
        const stored = localStorage.getItem('fakeNewsDetector');
        if (stored) {
            const data = JSON.parse(stored);
            this.predictionHistory = data.predictionHistory || [];
            this.feedbackData = data.feedbackData || { correct: 0, incorrect: 0 };
            this.totalPredictions = data.totalPredictions || 0;
            this.isAdminLoggedIn = data.isAdminLoggedIn || false;
            this.notifications = data.notifications || [];
            this.isDarkMode = data.isDarkMode || false;

            if (this.isAdminLoggedIn) {
                this.updateAdminUI();
            }

            this.updateNotificationBadge();
        }
    }

    initializeTheme() {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) {
            this.isDarkMode = savedTheme === 'dark';
            document.documentElement.setAttribute('data-theme', savedTheme);
            this.updateThemeIcon();
        }
    }

    toggleTheme() {
        this.isDarkMode = !this.isDarkMode;
        const theme = this.isDarkMode ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        this.updateThemeIcon();
        this.showToast('Theme Changed', `Switched to ${theme} mode`, 'success');
    }

    updateThemeIcon() {
        const icon = document.querySelector('#themeToggle i');
        icon.className = this.isDarkMode ? 'fas fa-sun' : 'fas fa-moon';
    }

    toggleNotifications() {
        const panel = document.getElementById('notificationsPanel');
        const isVisible = panel.style.display !== 'none';
        panel.style.display = isVisible ? 'none' : 'block';
        if (!isVisible) {
            this.updateNotificationsList();
        }
    }

    addNotification(title, message, type = 'info') {
        const notification = {
            id: Date.now(),
            title,
            message,
            type,
            timestamp: new Date().toISOString(),
        };

        this.notifications.unshift(notification);
        if (this.notifications.length > 50) {
            this.notifications = this.notifications.slice(0, 50);
        }

        this.updateNotificationBadge();
        this.updateNotificationsList();
        this.saveData();
    }

    updateNotificationBadge() {
        const badge = document.getElementById('notificationCount');
        badge.textContent = this.notifications.length;
        badge.style.display = this.notifications.length > 0 ? 'flex' : 'none';
    }

    updateNotificationsList() {
        const list = document.getElementById('notificationsList');

        if (this.notifications.length === 0) {
            list.innerHTML =
                '<div class="notification-item"><div class="notification-content"><div class="notification-title">No notifications</div><div class="notification-message">You\'re all caught up!</div></div></div>';
            return;
        }

        list.innerHTML = this.notifications
            .map(
                (notification) => `
            <div class="notification-item">
                <div class="notification-icon ${notification.type}">
                    <i class="fas fa-${this.getNotificationIcon(notification.type)}"></i>
                </div>
                <div class="notification-content">
                    <div class="notification-title">${notification.title}</div>
                    <div class="notification-message">${notification.message}</div>
                    <div class="notification-time">${new Date(notification.timestamp).toLocaleString()}</div>
                </div>
            </div>
        `,
            )
            .join('');
    }

    getNotificationIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle',
        };
        return icons[type] || 'info-circle';
    }

    clearNotifications() {
        this.notifications = [];
        this.updateNotificationBadge();
        this.updateNotificationsList();
        this.saveData();
        this.showToast('Notifications Cleared', 'All notifications have been removed', 'info');
    }

    clearAll() {
        if (confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
            document.getElementById('newsText').value = '';
            document.getElementById('fileInput').value = '';
            document.getElementById('fileInfo').innerHTML = '';
            document.getElementById('analyzeFileBtn').disabled = true;
            document.getElementById('resultsSection').style.display = 'none';
            this.lastPrediction = null;
            this.resetFeedbackUI();

            this.showToast('Cleared', 'All input data has been cleared', 'success');
        }
    }

    showHelpModal() {
        document.getElementById('helpModal').style.display = 'flex';
    }

    hideHelpModal() {
        document.getElementById('helpModal').style.display = 'none';
    }

    showToast(title, message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div class="toast-icon">
                <i class="fas fa-${this.getNotificationIcon(type)}"></i>
            </div>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        container.appendChild(toast);
        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, 5000);
    }

    updateWelcomeStats() {
        document.getElementById('totalAnalyzed').textContent = this.totalPredictions.toLocaleString();

        const totalFeedback = this.feedbackData.correct + this.feedbackData.incorrect;
        const accuracy = totalFeedback > 0 ? (this.feedbackData.correct / totalFeedback) * 100 : 85.2;
        document.getElementById('accuracyRate').textContent = `${accuracy.toFixed(1)}%`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const detector = new FakeNewsDetector();

    if (detector.predictionHistory.length === 0) {
        detector.predictionHistory = [
            {
                prediction: 'Real',
                confidence: 87,
                text: 'Scientists discover new method for detecting fake news using machine learning algorithms...',
                timestamp: new Date(Date.now() - 3_600_000).toISOString(),
                feedback: 'correct',
            },
            {
                prediction: 'Fake',
                confidence: 92,
                text: 'Breaking: Aliens land in Times Square, government confirms cover-up...',
                timestamp: new Date(Date.now() - 7_200_000).toISOString(),
                feedback: 'correct',
            },
            {
                prediction: 'Real',
                confidence: 78,
                text: 'New study shows significant improvement in renewable energy efficiency...',
                timestamp: new Date(Date.now() - 10_800_000).toISOString(),
                feedback: 'correct',
            },
        ];
        detector.feedbackData = { correct: 3, incorrect: 0 };
        detector.totalPredictions = 3;
        detector.saveData();
    }
});

