// Modal Controller - Manage all modal dialogs

const ModalController = (function() {
    'use strict';

    let modals = {};

    /**
     * Initialize modal controller
     */
    function init() {
        // Register all modals
        modals.action = document.getElementById('actionModal');
        modals.config = document.getElementById('configModal');
        modals.addObs = document.getElementById('addObsModal');

        setupEventListeners();
    }

    /**
     * Set up event listeners
     */
    function setupEventListeners() {
        // Action button
        const actionBtn = document.getElementById('actionBtn');
        if (actionBtn) {
            actionBtn.addEventListener('click', function() {
                showModal('actionModal');
            });
        }

        // Config button
        const configBtn = document.getElementById('configBtn');
        if (configBtn) {
            configBtn.addEventListener('click', function() {
                showModal('configModal');
            });
        }

        // Close buttons
        const closeButtons = document.querySelectorAll('.close');
        closeButtons.forEach(function(btn) {
            btn.addEventListener('click', function() {
                const modalId = this.dataset.modal;
                hideModal(modalId);
            });
        });

        // Click outside modal to close
        Object.values(modals).forEach(function(modal) {
            if (!modal) return;
            modal.addEventListener('click', function(e) {
                if (e.target === modal) {
                    hideModal(modal.id);
                }
            });
        });

        // Setup Action Modal handlers
        setupActionModal();

        // Setup Config Modal handlers
        setupConfigModal();

        // Setup Add Observation Modal handlers
        setupAddObsModal();
    }

    /**
     * Setup Action Modal
     */
    function setupActionModal() {
        // Video input
        const videoInput = document.getElementById('videoInput');
        if (videoInput) {
            videoInput.addEventListener('change', function(e) {
                const file = e.target.files[0];
                if (file && typeof VideoController !== 'undefined') {
                    VideoController.loadVideo(file);
                }
            });
        }

        // CSV input
        const csvInput = document.getElementById('csvInput');
        if (csvInput) {
            csvInput.addEventListener('change', function(e) {
                const file = e.target.files[0];
                if (file) {
                    loadCSVFile(file);
                }
            });
        }

        // Export CSV button
        const exportBtn = document.getElementById('exportCsvBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', function() {
                if (typeof ExportController !== 'undefined') {
                    ExportController.exportToCSV();
                }
            });
        }
    }

    /**
     * Setup Config Modal
     */
    function setupConfigModal() {
        const saveBtn = document.getElementById('saveConfigBtn');
        if (saveBtn) {
            saveBtn.addEventListener('click', function() {
                saveConfig();
            });
        }

        // Load current config values
        const config = DataManager.getConfig();
        const mapRangeInput = document.getElementById('mapRange');
        const videoFpsInput = document.getElementById('videoFps');
        const mapZoomInput = document.getElementById('mapZoom');

        if (mapRangeInput) mapRangeInput.value = config.mapRange;
        if (videoFpsInput) videoFpsInput.value = config.fps;
        if (mapZoomInput) mapZoomInput.value = config.mapZoom;
    }

    /**
     * Setup Add Observation Modal
     */
    function setupAddObsModal() {
        const addBtn = document.getElementById('addObsBtn');
        const cancelBtn = document.getElementById('cancelObsBtn');

        if (addBtn) {
            addBtn.addEventListener('click', function() {
                addObservation();
            });
        }

        if (cancelBtn) {
            cancelBtn.addEventListener('click', function() {
                hideModal('addObsModal');
            });
        }
    }

    /**
     * Load CSV file
     */
    function loadCSVFile(file) {
        const reader = new FileReader();

        reader.onload = function(e) {
            const csvContent = e.target.result;

            try {
                const frameCount = DataManager.parseCSV(csvContent);

                if (frameCount > 0) {
                    // Emit data loaded event
                    if (typeof EventBus !== 'undefined') {
                        EventBus.emit(EVENTS.DATA_LOADED, { frameCount: frameCount });
                    }

                    hideModal('actionModal');
                    alert(`Successfully loaded ${frameCount} frames`);
                } else {
                    alert('No data found in CSV file');
                }
            } catch (error) {
                console.error('Error parsing CSV:', error);
                alert('Error parsing CSV file. Please check the file format.');
            }
        };

        reader.onerror = function() {
            alert('Error reading file');
        };

        reader.readAsText(file);
    }

    /**
     * Save configuration
     */
    function saveConfig() {
        const mapRange = parseInt(document.getElementById('mapRange').value);
        const videoFps = parseInt(document.getElementById('videoFps').value);
        const videoSync = parseInt(document.getElementById('videoSync').value);
        const mapZoom = parseInt(document.getElementById('mapZoom').value);
        const frameOffsetS = parseInt(document.getElementById('frameOffsetS').value);
        const playOnClick = document.getElementById('playOnClick').checked;
        const seekOffsetS = parseInt(document.getElementById('seekOffsetS').value);
        
        if (isNaN(mapRange) || isNaN(videoFps) || isNaN(mapZoom) 
            || isNaN(videoSync)|| isNaN(frameOffsetS) || isNaN(seekOffsetS)) {
            alert('Please enter valid numbers for all fields');
            return;
        }

        // Update config
        DataManager.updateConfig({
            mapRange: mapRange,
            fps: videoFps,
            mapZoom: mapZoom,
            videoSync: videoSync,
            frameOffsetS: frameOffsetS,
            playOnClick: playOnClick,
            seekOffsetS: seekOffsetS
        });

        // Emit config updated event
        if (typeof EventBus !== 'undefined') {
            EventBus.emit(EVENTS.CONFIG_UPDATED, {
                mapRange: mapRange,
                fps: videoFps,
                mapZoom: mapZoom,
                videoSync: videoSync,
                frameOffsetS: frameOffsetS,
                playOnClick: playOnClick,
                seekOffsetS: seekOffsetS
            });
        }

        hideModal('configModal');
    }

    /**
     * Add observation
     */
    function addObservation() {
        const obsType = document.getElementById('obsType').value;
        const obsDetails = document.getElementById('obsDetails').value.trim();

        if (!obsDetails) {
            alert('Please enter observation details');
            return;
        }

        const frameIndex = typeof Table2Controller !== 'undefined' ?
            Table2Controller.getCurrentFrameIndex() : -1;

        if (frameIndex === -1) {
            alert('No frame selected');
            return;
        }

        // Add observation to data
        if (DataManager.addObservation(frameIndex, obsType, obsDetails)) {
            // Emit observation added event
            if (typeof EventBus !== 'undefined') {
                EventBus.emit(EVENTS.OBSERVATION_ADDED, { frameIndex: frameIndex });
            }

            // Clear form
            document.getElementById('obsDetails').value = '';

            hideModal('addObsModal');
        } else {
            alert('Failed to add observation');
        }
    }

    /**
     * Show a modal
     */
    function showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
        }
    }

    /**
     * Hide a modal
     */
    function hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
        }
    }

    // Public API
    return {
        init,
        showModal,
        hideModal
    };
})();
