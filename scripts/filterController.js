// Filter Controller - Filter dropdown and search functionality

const FilterController = (function() {
    'use strict';

    let filterDropdown = null;
    let searchInput = null;
    let searchTimeout = null;

    /**
     * Initialize filter controller
     */
    function init() {
        filterDropdown = document.getElementById('filterDropdown');
        searchInput = document.getElementById('searchInput');

        if (!filterDropdown || !searchInput) {
            console.error('Filter elements not found');
            return;
        }

        setupEventListeners();
    }

    /**
     * Set up event listeners
     */
    function setupEventListeners() {
        // Filter dropdown change
        filterDropdown.addEventListener('change', function() {
            applyFilters();
        });

        // Search input with debounce
        searchInput.addEventListener('input', function() {
            if (searchTimeout) {
                clearTimeout(searchTimeout);
            }

            searchTimeout = setTimeout(function() {
                applyFilters();
            }, 300); // 300ms debounce
        });
    }

    /**
     * Apply current filters
     */
    function applyFilters() {
        const filterType = filterDropdown.value;
        const searchText = searchInput.value.trim();

        // Get filtered frames
        const filteredFrames = DataManager.getFilteredFrames(filterType, searchText);

        // Emit filter applied event
        if (typeof EventBus !== 'undefined') {
            EventBus.emit(EVENTS.FILTER_APPLIED, {
                filterType: filterType,
                searchText: searchText,
                frames: filteredFrames
            });
        }

        const config = {'filteredView': filteredFrames.length!=DataManager.getAllFrames().length};
        DataManager.updateConfig(config);

        console.log(`Filter applied: ${filteredFrames.length} frames match`);
    }

    /**
     * Clear all filters
     */
    function clearFilters() {
        filterDropdown.value = '';
        searchInput.value = '';
        applyFilters();
    }

    /**
     * Get current filter values
     */
    function getCurrentFilters() {
        return {
            filterType: filterDropdown.value,
            searchText: searchInput.value.trim()
        };
    }

    /**
     * Build filter dropdown options from data
     */
    function buildFilterOptions() {
        const frames = DataManager.getAllFrames();
        const typeCounts = {};

        // Count occurrences of each type
        frames.forEach(frame => {
            frame.mapObjs.forEach(obj => {
                typeCounts[obj] = (typeCounts[obj] || 0) + 1;
            });
        });

        var anyObs = 0;
        frames.forEach(obj => {
                anyObs += (obj.mapObjs.length>0 || obj.observations.length>0);
            });

        // Sort types by count (descending) then alphabetically
        const sortedTypes = Object.keys(typeCounts).sort((a, b) => {
            if (typeCounts[b] !== typeCounts[a]) {
                return typeCounts[b] - typeCounts[a];
            }
            return a.localeCompare(b);
        });

        // Clear existing options (except first "Filter by" option)
        filterDropdown.innerHTML = '<option value="">Show All  </option>';
        filterDropdown.innerHTML+= '<option value="__any">Any Obs. ('+anyObs+')  </option>';

        // Add options with counts
        sortedTypes.forEach(type => {
            const option = document.createElement('option');
            option.value = type;
            option.textContent = `${type} (${typeCounts[type]})`;
            filterDropdown.appendChild(option);
        });

        console.log(`Filter options built: ${sortedTypes.length} types`);
    }

    // Public API
    return {
        init,
        applyFilters,
        clearFilters,
        getCurrentFilters,
        buildFilterOptions
    };
})();
