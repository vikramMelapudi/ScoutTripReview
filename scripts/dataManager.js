// Data Manager - Central data store and CSV parser

const DataManager = (function() {
    'use strict';

    // Analytics data structure
    const analyticsData = {
        frames: [],
        currentFrameIndex: 0,
        config: {
            fps: 25,
            mapRange: 500,
            mapZoom: 15,
            videoSync: 1000,
            frameOffsetS: -5,
            playOnClick: false,
            filteredView: false, // is Filter view used
            clickedFrame: 0,     //clicked frame# in table-1
            seekOffsetS: 5,
            dummy: 0
        }
    };

    /**
     * Parse CSV content to analytics data structure
     * Expected format: ,nfr,frame,dist,lat,long,ocr,mapObjs,nMapObjs
     */
    function parseCSV(csvContent) {
        const lines = csvContent.trim().split('\n');
        const frames = [];

        // Skip header row
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            // Split by comma, but handle quoted values
            const parts = parseCSVLine(line);

            if (parts.length < 8) continue;

            try {
                // Parse mapObjs - handle both [] and ['item1', 'item2'] formats
                let mapObjs = [];
                const mapObjsStr = parts[6].trim();
                if (mapObjsStr && mapObjsStr !== '[]') {
                    // Remove brackets and parse as JSON array
                    const cleanStr = mapObjsStr.replace(/'/g, '"');
                    mapObjs = JSON.parse(cleanStr);
                }

                const frame = {
                    rowIndex: parseInt(parts[0]) || i - 1,
                    nfr: parseInt(parts[1]) || 0,
                    frame: parseInt(parts[2]) || 0,
                    lat: parseFloat(parts[3]) || 0,
                    long: parseFloat(parts[4]) || 0,
                    ocr: parts[5] || '',
                    mapObjs: mapObjs,
                    nMapObjs: parseInt(parts[7]) || 0,
                    observations: []  // User-added observations
                };

                frames.push(frame);
            } catch (error) {
                console.warn(`Failed to parse line ${i}:`, error);
            }
        }

        analyticsData.frames = frames;
        analyticsData.currentFrameIndex = 0;

        console.log(`Loaded ${frames.length} frames from CSV`);
        return frames.length;
    }

    /**
     * Parse a CSV line handling quoted values
     */
    function parseCSVLine(line) {
        const parts = [];
        let current = '';
        let inQuotes = false;
        let inBrackets = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === '[') {
                inBrackets = true;
                current += char;
            } else if (char === ']') {
                inBrackets = false;
                current += char;
            } else if (char === ',' && !inQuotes && !inBrackets) {
                parts.push(current);
                current = '';
            } else {
                current += char;
            }
        }
        parts.push(current);

        return parts;
    }

    /**
     * Get current frame
     */
    function getCurrentFrame() {
        if (analyticsData.frames.length === 0) return null;
        return analyticsData.frames[analyticsData.currentFrameIndex];
    }

    /**
     * Get frame by index
     */
    function getFrame(index) {
        if (index < 0 || index >= analyticsData.frames.length) return null;
        return analyticsData.frames[index];
    }

    /**
     * Set current frame by index
     */
    function setCurrentFrame(index) {
        if (index >= 0 && index < analyticsData.frames.length) {
            analyticsData.currentFrameIndex = index;
            return true;
        }
        return false;
    }

    /**
     * Find closest frame to a given frame number
     */
    function findClosestFrame(frameNumber) {
        if (analyticsData.frames.length === 0) return null;

        let closestIndex = 0;
        let minDiff = Math.abs(analyticsData.frames[0].frame - frameNumber);

        for (let i = 1; i < analyticsData.frames.length; i++) {
            const diff = Math.abs(analyticsData.frames[i].frame - frameNumber);
            if (diff < minDiff) {
                minDiff = diff;
                closestIndex = i;
            }
        }

        analyticsData.currentFrameIndex = closestIndex;
        return {
            frame: analyticsData.frames[closestIndex],
            index: closestIndex
        };
    }

    /**
     * Delete a frame by index
     */
    function deleteFrame(index) {
        if (index >= 0 && index < analyticsData.frames.length) {
            analyticsData.frames.splice(index, 1);

            // Adjust current frame index if needed
            if (analyticsData.currentFrameIndex >= analyticsData.frames.length) {
                analyticsData.currentFrameIndex = Math.max(0, analyticsData.frames.length - 1);
            }

            return true;
        }
        return false;
    }

    /**
     * Add observation to a frame
     */
    function addObservation(frameIndex, type, obs) {
        if (frameIndex >= 0 && frameIndex < analyticsData.frames.length) {
            var s = obs.split(';');
            var name = '';
            var comm = '';
            if(s.length==1) name = obs;
            else {
                name = s[0];
                comm = s[1];
            }
            analyticsData.frames[frameIndex].observations.push({
                type: type+':'+name,
                obs: comm,
                timestamp: Date.now()
            });
            return true;
        }
        return false;
    }

    /**
     * Delete observation from a frame
     */
    function deleteObservation(frameIndex, obsIndex) {
        if (frameIndex >= 0 && frameIndex < analyticsData.frames.length) {
            const frame = analyticsData.frames[frameIndex];
            const totalObs = frame.mapObjs.length + frame.observations.length;

            if (obsIndex < frame.mapObjs.length) {
                // Delete from mapObjs
                frame.mapObjs.splice(obsIndex, 1);
                frame.nMapObjs = frame.mapObjs.length;
            } else {
                // Delete from user observations
                const userObsIndex = obsIndex - frame.mapObjs.length;
                if (userObsIndex >= 0 && userObsIndex < frame.observations.length) {
                    frame.observations.splice(userObsIndex, 1);
                }
            }
            return true;
        }
        return false;
    }

    /**
     * Filter frames by map object type and/or search text
     */
    function getFilteredFrames(filterType, searchText) {
        let filtered = analyticsData.frames;

        // Filter by map object type
        if (filterType) {
            if (filterType=='__any') {
                filtered = filtered.filter(frame =>
                    frame.mapObjs.length>0 || frame.observations.length>0
                );
            } else {
                filtered = filtered.filter(frame =>
                    frame.mapObjs.includes(filterType)
                );
            }
        }

        // Filter by search text
        if (searchText) {
            const searchLower = searchText.toLowerCase();
            filtered = filtered.filter(frame => {
                // Search in frame number, OCR, map objects, and observations
                const frameStr = frame.frame.toString();
                const ocrStr = frame.ocr.toLowerCase();
                const mapObjsStr = frame.mapObjs.join(' ').toLowerCase();
                const obsStr = frame.observations.map(o => `${o.type} ${o.obs}`).join(' ').toLowerCase();

                return frameStr.includes(searchLower) ||
                       ocrStr.includes(searchLower) ||
                       mapObjsStr.includes(searchLower) ||
                       obsStr.includes(searchLower);
            });
            alert('Found '+filtered.length+' relevant entries');
        }
        return filtered;
    }

    function updateTable2(index) {
        if((analyticsData.config.filteredView==false)||(analyticsData.config.clickedFrame<0)) return true;
        
        if(index>analyticsData.config.clickedFrame) {
            analyticsData.config.clickedFrame = -1;
            return true;
        }
        
        const delta = analyticsData.config.seekOffsetS*analyticsData.config.fps;
        if(index<(analyticsData.config.clickedFrame-delta-50)) {
            analyticsData.config.clickedFrame = -1;
            return true;
        }

        return false;
    }

    function setClickedFrame(indx) {
        analyticsData.config.clickedFrame = indx;
    }

    /**
     * Get all frames
     */
    function getAllFrames() {
        return analyticsData.frames;
    }

    /**
     * Get configuration
     */
    function getConfig() {
        return analyticsData.config;
    }

    /**
     * Update configuration
     */
    function updateConfig(config) {
        analyticsData.config = { ...analyticsData.config, ...config };
    }

    /**
     * Get total frame count
     */
    function getFrameCount() {
        return analyticsData.frames.length;
    }

    /**
     * Clear all data
     */
    function clearData() {
        analyticsData.frames = [];
        analyticsData.currentFrameIndex = 0;
    }

    function getFrameTime(frameNo) {
        var timeInS = frameNo/analyticsData.config.fps;
        var h = Math.floor(timeInS/3600);
        timeInS = timeInS - h*3600;
        var m = Math.floor(timeInS/60);
        var s = timeInS - m*60;

        function getNo(x) {
            var xx = ""+x;
            if (xx.length==1) xx = "0"+xx;
            return xx;
        }
        return getNo(h)+":"+getNo(m)+":"+getNo(s);
    }

    // Public API
    return {
        parseCSV,
        getCurrentFrame,
        getFrame,
        setCurrentFrame,
        findClosestFrame,
        deleteFrame,
        addObservation,
        deleteObservation,
        getFilteredFrames,
        getAllFrames,
        getConfig,
        updateConfig,
        getFrameCount,
        clearData,
        updateTable2,
        setClickedFrame,
        getFrameTime
    };
})();
