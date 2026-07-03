// Table-1 Controller - Timeline table with virtual scrolling

const Table1Controller = (function() {
    'use strict';

    let container = null;
    let tbody = null;
    let spacer = null;
    let frames = [];
    let filteredFrames = [];
    let activeFrameIndex = -1;
    let seekLeftBtn = null;
    let seekRightBtn = null;

    // Virtual scrolling settings
    const ROW_HEIGHT = 33; // Approximate row height in pixels
    const BUFFER_SIZE = 10; // Number of rows to render above and below viewport
    let visibleRange = { start: 0, end: 50 };
    let scrollTimeout = null;

    /**
     * Initialize Table-1 controller
     */
    function init() {
        container = document.getElementById('table1Container');
        tbody = document.getElementById('table1Body');
        spacer = document.getElementById('table1Spacer');
        seekLeftBtn = document.getElementById('seekLeftBtn');
        seekRightBtn = document.getElementById('seekRightBtn');

        if (!container || !tbody || !spacer) {
            console.error('Table-1 elements not found');
            return;
        }

        setupEventListeners();
    }

    /**
     * Set up event listeners
     */
    function setupEventListeners() {
        // Scroll event for virtual scrolling
        container.addEventListener('scroll', handleScroll);

        seekLeftBtn.addEventListener('click', function() {
            var seekOffsetS = DataManager.getConfig().seekOffsetS;
            console.info('seek left:'+seekOffsetS);
            VideoController.seekToTime(Math.max(0,VideoController.getCurrentTime()-seekOffsetS));
        });

        seekRightBtn.addEventListener('click', function() {
            var seekOffsetS = DataManager.getConfig().seekOffsetS;
            console.info('seek right:'+seekOffsetS);
            VideoController.seekToTime(Math.max(0,VideoController.getCurrentTime()+seekOffsetS));
        });

        // Row click event delegation
        tbody.addEventListener('click', function(e) {
            // Handle delete button click
            if (e.target.classList.contains('btn-delete-inline')) {
                e.stopPropagation();
                const frameIndex = parseInt(e.target.dataset.frameIndex);
                if (!isNaN(frameIndex)) {
                    handleDeleteClick(frameIndex);
                }
                return;
            }

            const row = e.target.closest('tr');
            if (!row || row.classList.contains('empty-state')) return;

            const frameIndex = parseInt(row.dataset.frameIndex);
            if (!isNaN(frameIndex)) {
                handleRowClick(frameIndex);
            }
        });
    }

    /**
     * Handle scroll event for virtual scrolling
     */
    function handleScroll() {
        // Throttle scroll updates for better performance
        if (scrollTimeout) {
            clearTimeout(scrollTimeout);
        }

        scrollTimeout = setTimeout(function() {
            updateVisibleRange();
            renderVisibleRows();
        }, 50);
    }

    /**
     * Update visible range based on scroll position
     */
    function updateVisibleRange() {
        const scrollTop = container.scrollTop;
        const viewportHeight = container.clientHeight;

        const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - BUFFER_SIZE);
        const end = Math.min(
            filteredFrames.length,
            Math.ceil((scrollTop + viewportHeight) / ROW_HEIGHT) + BUFFER_SIZE
        );

        visibleRange = { start, end };
    }

    /**
     * Render the table with optional filtered frames
     */
    function render(framesToRender) {
        // Use provided frames or all frames from DataManager
        if (framesToRender) {
            filteredFrames = framesToRender;
        } else {
            filteredFrames = DataManager.getAllFrames();
        }

        frames = DataManager.getAllFrames(); // Keep reference to all frames

        // Update spacer height for virtual scrolling
        spacer.style.height = (filteredFrames.length * ROW_HEIGHT) + 'px';

        // Reset scroll position
        container.scrollTop = 0;

        // Initial render
        updateVisibleRange();
        renderVisibleRows();
    }

    /**
     * Render only visible rows (virtual scrolling)
     */
    function renderVisibleRows() {
        if (filteredFrames.length === 0) {
            tbody.innerHTML = '<tr class="empty-state"><td colspan="3">No analytics loaded</td></tr>';
            return;
        }

        const fragment = document.createDocumentFragment();
        const offsetTop = visibleRange.start * ROW_HEIGHT;

        for (let i = visibleRange.start; i < visibleRange.end; i++) {
            const frame = filteredFrames[i];
            const originalIndex = frames.indexOf(frame);

            const row = createRow(frame, originalIndex);

            // Position row absolutely
            row.style.position = 'absolute';
            row.style.top = (i * ROW_HEIGHT) + 'px';
            row.style.width = '100%';

            fragment.appendChild(row);
        }

        // Clear and append new rows
        tbody.innerHTML = '';
        tbody.appendChild(fragment);
    }

    /**
     * Create a table row for a frame
     */
    function createRow(frame, frameIndex) {
        const row = document.createElement('tr');
        row.dataset.frameIndex = frameIndex;

        if (frameIndex === activeFrameIndex) {
            row.classList.add('active');
        }

        // Frame number with count badge and delete button
        const tdFrame = document.createElement('td');

        // Create container for frame info
        const frameContainer = document.createElement('div');
        frameContainer.className = 'frame-row-content';

        // Frame number and count
        const frameInfo = document.createElement('span');
        frameInfo.className = 'frame-number';
        // frameInfo.textContent = `Frame ${frame.frame}`;
        frameInfo.textContent = DataManager.getFrameTime(frame.frame);

        // Add count badge if there are map objects
        var totalCount = frame.mapObjs.length;
        if(frame.observations) totalCount += frame.observations.length;
        if (totalCount > 0) {
            const countBadge = document.createElement('span');
            countBadge.className = 'count-badge';
            countBadge.textContent = totalCount;//frame.nMapObjs;
            countBadge.title = `${totalCount} observation(s)`;
            frameInfo.appendChild(countBadge);
        }

        frameContainer.appendChild(frameInfo);

        /*
        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete-inline';
        deleteBtn.textContent = 'Delete';
        deleteBtn.title = 'Delete this frame';
        deleteBtn.dataset.frameIndex = frameIndex;
        frameContainer.appendChild(deleteBtn);
        */

        tdFrame.appendChild(frameContainer);
        row.appendChild(tdFrame);

        return row;
    }

    /**
     * Handle row click
     */
    function handleRowClick(frameIndex) {
        if (typeof EventBus !== 'undefined') {
            DataManager.setClickedFrame(frameIndex);
            EventBus.emit(EVENTS.FRAME_CHANGED, {
                index: frameIndex,
                fromVideo: false
            });
                        
        }
    }

    /**
     * Handle delete button click
     */
    function handleDeleteClick(frameIndex) {
        const frame = DataManager.getFrame(frameIndex);
        if (!frame) return;

        const confirmed = confirm(`Delete frame ${frame.frame}? This action cannot be undone.`);
        if (!confirmed) return;

        // Delete frame
        if (DataManager.deleteFrame(frameIndex)) {
            if (typeof EventBus !== 'undefined') {
                EventBus.emit(EVENTS.FRAME_DELETED, { index: frameIndex });
            }
        }
    }

    /**
     * Highlight a specific frame
     */
    function highlightFrame(frameIndex) {
        activeFrameIndex = frameIndex;
        // Scroll to frame first (this will trigger re-render)
        scrollToFrame(frameIndex);

        // Immediate re-render to update highlighting without waiting for scroll
        renderVisibleRows();
    }

    /**
     * Scroll to a specific frame
     */
    function scrollToFrame(frameIndex) {
        // Find frame position in filtered frames
        const frame = frames[frameIndex];
        const filteredIndex = filteredFrames.indexOf(frame);

        if (filteredIndex === -1) return;

        const rowTop = filteredIndex * ROW_HEIGHT;
        const viewportHeight = container.clientHeight;

        // Center the row in the viewport
        const centerOffset = (viewportHeight / 2) - (ROW_HEIGHT / 2);
        const targetScrollTop = Math.max(0, rowTop - centerOffset);

        // Smooth scroll to position
        container.scrollTo({
            top: targetScrollTop,
            behavior: 'smooth'
        });

        // Trigger re-render after scroll
        setTimeout(() => {
            updateVisibleRange();
            renderVisibleRows();
        }, 100);
    }

    /**
     * Get active frame index
     */
    function getActiveFrameIndex() {
        return activeFrameIndex;
    }

    // Public API
    return {
        init,
        render,
        highlightFrame,
        scrollToFrame,
        getActiveFrameIndex,
        handleRowClick
    };
})();
