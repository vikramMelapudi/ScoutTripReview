// Video Controller - Video playback and synchronization

const VideoController = (function() {
    'use strict';

    let videoElement = null;
    let videoSource = null;
    let isVideoLoaded = false;
    let isSeeking = false;
    let seekThrottle = null;
    let timeLoopForSync = null;

    /**
     * Initialize video controller
     */
    function init() {
        videoElement = document.getElementById('videoPlayer');
        videoSource = document.getElementById('videoSource');

        if (!videoElement) {
            console.error('Video element not found');
            return;
        }

        setupEventListeners();
    }

    /**
     * Set up video event listeners
     */
    function setupEventListeners() {
        videoElement.addEventListener('play', (event) => {
            play();
        });

        videoElement.addEventListener('pause', (event) => {
            pause();
        });

        // Video loaded metadata
        videoElement.addEventListener('loadedmetadata', function() {
            isVideoLoaded = true;
            console.log(`Video loaded: ${videoElement.duration}s, ${videoElement.videoWidth}x${videoElement.videoHeight}`);

            if (typeof EventBus !== 'undefined') {
                EventBus.emit(EVENTS.VIDEO_LOADED, {
                    duration: videoElement.duration,
                    width: videoElement.videoWidth,
                    height: videoElement.videoHeight
                });
            }
        });

        // Video seek event (throttled)
        videoElement.addEventListener('seeked', function() {
            if (isSeeking) return;

            isSeeking = true;

            // Throttle seek events
            if (seekThrottle) {
                clearTimeout(seekThrottle);
            }

            seekThrottle = setTimeout(function() {
                handleVideoSeek();
                isSeeking = false;
            }, 100); // 100ms throttle
        });

        // Video time update (for play tracking)
        videoElement.addEventListener('timeupdate', function() {
            // Could implement real-time frame tracking here if needed
        });

        // Video error
        videoElement.addEventListener('error', function(e) {
            console.error('Video error:', e);
            alert('Error loading video file. Please check the file format.');
        });
    }

    /**
     * Handle video seek event
     */
    function handleVideoSeek() {
        const config = DataManager.getConfig();
        const currentFrame = getCurrentFrame(config.fps);

        // Find closest analytics frame
        const result = DataManager.findClosestFrame(currentFrame);

        if (result && typeof EventBus !== 'undefined') {
            EventBus.emit(EVENTS.FRAME_CHANGED, {
                index: result.index,
                fromVideo: true  // Flag to prevent circular updates
            });
        }
    }

    /**
     * Load video from file
     */
    function loadVideo(file) {
        if (!file) return false;

        // Check if it's a video file
        if (!file.type.startsWith('video/')) {
            alert('Please select a valid video file');
            return false;
        }

        // Create object URL for the video file
        const url = URL.createObjectURL(file);

        // Set video source
        videoSource.src = url;
        videoElement.load();

        console.log('Loading video:', file.name);
        return true;
    }

    /**
     * Seek video to a specific frame
     */
    function seekToFrame(frameNumber) {
        if (!isVideoLoaded) {
            console.warn('Video not loaded yet');
            return false;
        }

        const config = DataManager.getConfig();
        var offsetS = 0;
        if(config.filteredView) offsetS = config.frameOffsetS;
        const timestamp = frameToTime(frameNumber, config.fps, offsetS);

        // Set video current time
        if (timestamp <= videoElement.duration) {
            videoElement.currentTime = timestamp;
            if(config.playOnClick) play();
            return true;
        }

        return false;
    }

    /**
     * Seek video to a specific time
     */
    function seekToTime(timestamp) {
        if (!isVideoLoaded) {
            console.warn('Video not loaded yet');
            return false;
        }
        
        // Set video current time
        if (timestamp <= videoElement.duration) {
            videoElement.currentTime = timestamp;
            return true;
        }

        return false;
    }    

    /**
     * Get current video frame number
     */
    function getCurrentFrame(fps) {
        if (!isVideoLoaded) return 0;
        return Math.floor(videoElement.currentTime * fps);
    }

    /**
     * Convert frame number to timestamp
     */
    function frameToTime(frameNumber, fps, offsetS) {
        console.info('applying offetS '+offsetS);
        return Math.max(0,frameNumber/ fps + offsetS) ;
    }

    /**
     * Convert timestamp to frame number
     */
    function timeToFrame(timestamp, fps) {
        return Math.floor(timestamp * fps);
    }

    /**
     * Get video duration
     */
    function getDuration() {
        return isVideoLoaded ? videoElement.duration : 0;
    }

    /**
     * Get video current time
     */
    function getCurrentTime() {
        return isVideoLoaded ? videoElement.currentTime : 0;
    }

    function syncFrame() {
        console.info('handleVideoSeek called from syncFrame...');
        handleVideoSeek();
    }

    /**
     * Play video
     */
    function play() {
        console.info('play clicked...');
        if (isVideoLoaded) {
            const config = DataManager.getConfig();
            videoElement.play();
            if(timeLoopForSync) {
                clearInterval(timeLoopForSync);
                timeLoopForSync = null;
            }
            console.info('starting syncFrame')
            timeLoopForSync = setInterval(syncFrame, config.videoSync);
        }
    }

    /**
     * Pause video
     */
    function pause() {
        if(timeLoopForSync) {
            console.info('syncFrame cancelled ...');
            clearInterval(timeLoopForSync);
        }
        if (isVideoLoaded) {
            videoElement.pause();
        }
    }

    /**
     * Check if video is loaded
     */
    function isLoaded() {
        return isVideoLoaded;
    }

    // Public API
    return {
        init,
        loadVideo,
        seekToFrame,
        seekToTime,
        getCurrentFrame,
        frameToTime,
        timeToFrame,
        getDuration,
        getCurrentTime,
        play,
        pause,
        isLoaded
    };
})();
