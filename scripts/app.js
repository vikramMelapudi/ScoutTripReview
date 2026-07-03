// Main Application Controller with Event Bus

(function() {
    'use strict';

    // Event Bus for component communication
    const EventBus = {
        events: {},

        on(event, callback) {
            if (!this.events[event]) {
                this.events[event] = [];
            }
            this.events[event].push(callback);
        },

        emit(event, data) {
            if (this.events[event]) {
                this.events[event].forEach(callback => callback(data));
            }
        },

        off(event, callback) {
            if (this.events[event]) {
                this.events[event] = this.events[event].filter(cb => cb !== callback);
            }
        }
    };

    // Event types
    const EVENTS = {
        FRAME_CHANGED: 'frame_changed',
        DATA_LOADED: 'data_loaded',
        OBSERVATION_ADDED: 'observation_added',
        OBSERVATION_DELETED: 'observation_deleted',
        FRAME_DELETED: 'frame_deleted',
        FILTER_APPLIED: 'filter_applied',
        VIDEO_LOADED: 'video_loaded',
        CONFIG_UPDATED: 'config_updated'
    };

    // Make EventBus and EVENTS globally available
    window.EventBus = EventBus;
    window.EVENTS = EVENTS;

    // Initialize application when DOM is ready
    document.addEventListener('DOMContentLoaded', function() {
        console.log('Scout Analytics Review Tool initializing...');

        // Initialize all controllers
        initializeControllers();

        // Set up event listeners
        setupEventListeners();

        // Show initial placeholders
        showPlaceholders();

        console.log('Application initialized successfully');
    });

    /**
     * Initialize all controllers
     */
    function initializeControllers() {
        // Initialize map
        if (typeof MapController !== 'undefined' && MapController.init) {
            MapController.init();
        }

        // Initialize modals
        if (typeof ModalController !== 'undefined' && ModalController.init) {
            ModalController.init();
        }

        // Initialize video controller
        if (typeof VideoController !== 'undefined' && VideoController.init) {
            VideoController.init();
        }

        // Initialize table controllers
        if (typeof Table1Controller !== 'undefined' && Table1Controller.init) {
            Table1Controller.init();
        }

        if (typeof Table2Controller !== 'undefined' && Table2Controller.init) {
            Table2Controller.init();
        }

        // Initialize filter controller
        if (typeof FilterController !== 'undefined' && FilterController.init) {
            FilterController.init();
        }

        // Initialize export controller
        if (typeof ExportController !== 'undefined' && ExportController.init) {
            ExportController.init();
        }
    }

    /**
     * Set up cross-component event listeners
     */
    function setupEventListeners() {
        // When data is loaded, initialize all components
        EventBus.on(EVENTS.DATA_LOADED, function(data) {
            console.log(`Data loaded: ${data.frameCount} frames`);
            hidePlaceholder('mapPlaceholder');

            // Build filter options from data
            if (typeof FilterController !== 'undefined' && FilterController.buildFilterOptions) {
                FilterController.buildFilterOptions();
            }

            // Update all displays
            if (typeof Table1Controller !== 'undefined') {
                Table1Controller.render();
            }

            if (typeof MapController !== 'undefined') {
                MapController.drawRoute();
            }

            // Select first frame
            if (data.frameCount > 0) {
                EventBus.emit(EVENTS.FRAME_CHANGED, { index: 0 });
            }
        });

        // When video is loaded
        EventBus.on(EVENTS.VIDEO_LOADED, function() {
            console.log('Video loaded');
            hidePlaceholder('videoPlaceholder');
        });

        // When frame changes, update all components
        EventBus.on(EVENTS.FRAME_CHANGED, function(data) {
            const frame = DataManager.getFrame(data.index);
            if (!frame) return;

            // Update current frame in data manager
            DataManager.setCurrentFrame(data.index);
            document.getElementById('videoFrameNo').innerHTML = DataManager.getFrameTime(frame.frame);
            // Update Table-1 highlight
            if (typeof Table1Controller !== 'undefined') {
                Table1Controller.highlightFrame(data.index);
            }
            
            var doUpdate = true;
            if(data.fromVideo)
                doUpdate = DataManager.updateTable2(data.index);
            if (doUpdate) {
                // Update Table-2 with frame details
                if (typeof Table2Controller !== 'undefined') {
                    Table2Controller.render(frame, data.index);
                }
            }

            // Update map position
            if (typeof MapController !== 'undefined') {
                MapController.updatePosition(frame.lat, frame.long);
            }

            // Update video position if not user-initiated video seek
            if (!data.fromVideo && typeof VideoController !== 'undefined') {
                VideoController.seekToFrame(frame.frame);
            }
        });

        // When frame is deleted
        EventBus.on(EVENTS.FRAME_DELETED, function(data) {
            console.log(`Frame deleted: ${data.index}`);

            // Re-render Table-1
            if (typeof Table1Controller !== 'undefined') {
                Table1Controller.render();
            }

            // Redraw map route
            if (typeof MapController !== 'undefined') {
                MapController.drawRoute();
            }

            // Select new current frame
            const currentFrame = DataManager.getCurrentFrame();
            if (currentFrame) {
                if(DataManager.getConfig().filteredView) {
                    var newIndex = DataManager.getFilteredFrames().indexOf(currentFrame);
                    newIndex = DataManager.getFilteredFrames()[newIndex];
                } else {
                    const newIndex = DataManager.getAllFrames().indexOf(currentFrame);
                }
                EventBus.emit(EVENTS.FRAME_CHANGED, { index: newIndex });
            }
        });

        // When observation is added or deleted
        EventBus.on(EVENTS.OBSERVATION_ADDED, function(data) {
            console.log('Observation added');
            Table1Controller.render();
            // Re-render Table-2 for current frame
            const frame = DataManager.getFrame(data.frameIndex);
            if (frame && typeof Table2Controller !== 'undefined') {
                Table2Controller.render(frame, data.frameIndex);
            }
        });

        EventBus.on(EVENTS.OBSERVATION_DELETED, function(data) {
            console.log('Observation deleted');
            // Re-render Table-2 for current frame
            const frame = DataManager.getFrame(data.frameIndex);
            if (frame && typeof Table2Controller !== 'undefined') {
                Table2Controller.render(frame, data.frameIndex);
            }
        });

        // When filter is applied
        EventBus.on(EVENTS.FILTER_APPLIED, function(data) {
            console.log('Filter applied:', data);
            // Re-render Table-1 with filtered data
            if (typeof Table1Controller !== 'undefined') {
                Table1Controller.render(data.frames);
            }
        });

        // When config is updated
        EventBus.on(EVENTS.CONFIG_UPDATED, function(data) {
            console.log('Config updated:', data);
        });
    }

    /**
     * Show initial placeholders
     */
    function showPlaceholders() {
        showPlaceholder('videoPlaceholder');
        showPlaceholder('mapPlaceholder');
    }

    /**
     * Show a placeholder
     */
    function showPlaceholder(id) {
        const element = document.getElementById(id);
        if (element) {
            element.classList.add('active');
        }
    }

    /**
     * Hide a placeholder
     */
    function hidePlaceholder(id) {
        const element = document.getElementById(id);
        if (element) {
            element.classList.remove('active');
        }
    }

    // Handle errors globally
    window.addEventListener('error', function(event) {
        console.error('Application error:', event.error);
    });

    // Prevent default drag and drop
    window.addEventListener('dragover', function(e) {
        e.preventDefault();
    });

    window.addEventListener('drop', function(e) {
        e.preventDefault();
    });
})();
