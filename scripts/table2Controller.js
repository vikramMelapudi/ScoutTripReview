// Table-2 Controller - Analytics details for selected frame

const Table2Controller = (function() {
    'use strict';

    let tbody = null;
    let frameInfo = null;
    let editBtn = null;
    let currentFrameIndex = -1;

    /**
     * Initialize Table-2 controller
     */
    function init() {
        tbody = document.getElementById('table2Body');
        frameInfo = document.getElementById('frameInfo');
        editBtn = document.getElementById('editBtn');

        if (!tbody || !frameInfo || !editBtn) {
            console.error('Table-2 elements not found');
            return;
        }

        setupEventListeners();
    }

    /**
     * Set up event listeners
     */
    function setupEventListeners() {
        // Edit button click
        editBtn.addEventListener('click', function() {
            if (currentFrameIndex === -1) {
                alert('Please select a frame first');
                return;
            }
            showAddObservationModal();
        });

        // Delete button click delegation
        tbody.addEventListener('click', function(e) {
            if (e.target.classList.contains('btn-delete')) {
                const obsIndex = parseInt(e.target.dataset.obsIndex);
                if (!isNaN(obsIndex)) {
                    handleDeleteObservation(obsIndex);
                }
            }
        });
    }

    /**
     * Render observations for a frame
     */
    function render(frame, frameIndex) {
        if (!frame) {
            tbody.innerHTML = '<tr class="empty-state"><td colspan="4">Select a frame from Table-1 to view details</td></tr>';
            frameInfo.textContent = 'No frame selected';
            currentFrameIndex = -1;
            return;
        }

        currentFrameIndex = frameIndex;

        // Update frame info
        // frameInfo.textContent = `#${frame.frame} (${frame.lat.toFixed(6)}, ${frame.long.toFixed(6)}) (ocr:${frame.ocr})`;
        frameInfo.textContent = "Observations at " + DataManager.getFrameTime(frame.frame);

        // Build observations list
        const observations = [];

        // Add map objects from CSV
        frame.mapObjs.forEach((obj, index) => {
            var src = "map";
            var typ = obj;
            if(obj.search('s:')==0) {
                var ss = obj.split(':');
                src = ss[1];
                typ = ss[2];
            }
            observations.push({
                type: typ,
                source: src,
                originalIndex: index
            });
        });

        // Add user observations
        frame.observations.forEach((obs, index) => {
            observations.push({
                type: obs.type,
                obs: obs.obs,
                source: 'user',
                originalIndex: frame.mapObjs.length + index
            });
        });

        // Render rows
        if (observations.length === 0) {
            tbody.innerHTML = '<tr class="empty-state"><td colspan="4">No observations for this frame</td></tr>';
            return;
        }

        const fragment = document.createDocumentFragment();

        observations.forEach((obs, index) => {
            const row = createObservationRow(obs, index);
            fragment.appendChild(row);
        });

        tbody.innerHTML = '';
        tbody.appendChild(fragment);
    }

    /**
     * Create observation row
     */
    function createObservationRow(obs, displayIndex) {
        const row = document.createElement('tr');

        // Serial number
        const tdSno = document.createElement('td');
        tdSno.textContent = displayIndex + 1;
        row.appendChild(tdSno);

        // Type
        const tdType = document.createElement('td');
        tdType.textContent = obs.type;
        if (obs.source === 'user') {
            tdType.style.fontWeight = 'bold';
            tdType.style.color = '#1976d2';
        }
        row.appendChild(tdType);

        // Observation
        const tdObs = document.createElement('td');
        tdObs.textContent = obs.source;
        tdObs.title = obs.source; // Tooltip for long text
        row.appendChild(tdObs);

        // Action (delete button for all observations)
        const tdAction = document.createElement('td');
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete';
        deleteBtn.textContent = 'Delete';
        deleteBtn.dataset.obsIndex = obs.originalIndex;
        deleteBtn.title = 'Delete this observation';
        tdAction.appendChild(deleteBtn);
        row.appendChild(tdAction);

        return row;
    }

    /**
     * Handle delete observation
     */
    function handleDeleteObservation(obsIndex) {
        const confirmed = confirm('Delete this observation? This action cannot be undone.');
        if (!confirmed) return;

        if (DataManager.deleteObservation(currentFrameIndex, obsIndex)) {
            if (typeof EventBus !== 'undefined') {
                EventBus.emit(EVENTS.OBSERVATION_DELETED, {
                    frameIndex: currentFrameIndex
                });
            }
        }
    }

    /**
     * Show add observation modal
     */
    function showAddObservationModal() {
        if (typeof ModalController !== 'undefined') {
            ModalController.showModal('addObsModal');
        }
    }

    /**
     * Get current frame index
     */
    function getCurrentFrameIndex() {
        return currentFrameIndex;
    }

    // Public API
    return {
        init,
        render,
        getCurrentFrameIndex
    };
})();
