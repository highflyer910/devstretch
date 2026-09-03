class NotificationManager {
    constructor() {
        this.reminderInterval = null;
        this.intervalMinutes = 45;
        this.isActive = false;
        this.soundEnabled = true;
        this.vibrationEnabled = true;
        this.audioUnlocked = false;
        this.alertSound = new Audio('sounds/beep-01a.wav');
        this.completeSound = new Audio('sounds/button-2.wav');
        this.vibrationPatterns = {
            reminder: [180, 80, 180, 80, 260],
            custom: [120, 70, 220],
            complete: [120, 60, 120, 60, 320]
        };
    }

    async requestPermission() {
        return this.unlockAudio();
    }

    async unlockAudio() {
        if (this.audioUnlocked || !this.soundEnabled) return true;

        try {
            this.alertSound.muted = true;
            await this.alertSound.play();
            this.alertSound.pause();
            this.alertSound.currentTime = 0;
            this.alertSound.muted = false;
            this.audioUnlocked = true;
            return true;
        } catch (e) {
            console.warn('DevStretch: audio unlock failed:', e);
            return false;
        }
    }

    async startReminder(minutes = 45) {
        await this.requestPermission();

        this.stopReminder();
        this.intervalMinutes = minutes;
        this.isActive = true;

        this.reminderInterval = setInterval(() => {
            this.sendStandUpNotification();
        }, minutes * 60 * 1000);

        return true;
    }

    stopReminder() {
        if (this.reminderInterval) {
            clearInterval(this.reminderInterval);
            this.reminderInterval = null;
        }
        this.isActive = false;
    }

    vibrate(patternName = 'reminder') {
        if (!this.vibrationEnabled || !('vibrate' in navigator)) return false;
        return navigator.vibrate(this.vibrationPatterns[patternName] || this.vibrationPatterns.reminder);
    }

    playAlert(sound = this.alertSound) {
        if (!this.soundEnabled) return;

        try {
            sound.currentTime = 0;
            const playPromise = sound.play();
            if (playPromise?.catch) {
                playPromise.catch(e => console.warn('DevStretch alert sound error:', e));
            }
        } catch (e) {
            console.warn('DevStretch alert sound error:', e);
        }
    }

    dispatchAlert(title, body, type = 'reminder') {
        window.dispatchEvent(new CustomEvent('devstretch:alert', {
            detail: { title, body, type }
        }));
    }

    async sendStandUpNotification() {
        const messages = [
            { title: "Stand up, dev! 🚀", body: `You've been coding for ${this.intervalMinutes} minutes. Time to Deploy to Standing Position.` },
            { title: "git push --yourself 💪", body: "Time for a DevStretch break. Your body filed a bug report." },
            { title: "⚠️ MEMORY LEAK DETECTED", body: "You've been sitting too long. Run garbage collection now." },
            { title: "Linter Warning: Posture 🦴", body: `${this.intervalMinutes}min break reminder. Open DevStretch and fix those warnings.` },
            { title: "Scheduled maintenance 🔧", body: "Time to take your system offline for a quick stretch. // It's a feature, not a bug" },
        ];

        const msg = messages[Math.floor(Math.random() * messages.length)];

        this.vibrate('reminder');
        this.playAlert(this.alertSound);
        this.dispatchAlert(msg.title, msg.body, 'reminder');
    }

    async sendCustomNotification(title, body) {
        this.vibrate('complete');
        this.playAlert(this.completeSound);
        this.dispatchAlert(title, body, 'complete');
    }
}
