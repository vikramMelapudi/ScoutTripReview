// Map Controller - Leaflet map with route trace and position marker

const MapController = (function() {
    'use strict';

    let map = null;
    let routePolyline = null;
    let currentMarker = null;
    let isInitialized = false;
    let allMarkers = null;
    var mapObj = null;

    /**
     * Initialize map
     */
    function init() {
        if (typeof L === 'undefined') {
            console.error('Leaflet library not loaded');
            return;
        }

        try {
            // Initialize map centered on a default location
            map = L.map('map', {
                center: [12.849, 77.674], // Bangalore area default
                zoom: 15,
                zoomControl: true
            });

            // Add OpenStreetMap tiles
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
                maxZoom: 19
            }).addTo(map);

            isInitialized = true;
            console.log('Map initialized successfully');
        } catch (error) {
            console.error('Error initializing map:', error);
        }
    }

    /**
     * Draw full route from analytics data
     */
    function drawRoute() {
        if (!isInitialized) return;

        // Remove existing route
        if (routePolyline) {
            map.removeLayer(routePolyline);
            routePolyline = null;
        }

        const frames = DataManager.getAllFrames();
        if (frames.length === 0) return;

        // Extract coordinates
        const coordinates = frames.map(frame => [frame.lat, frame.long]);

        // Draw polyline
        routePolyline = L.polyline(coordinates, {
            color: '#1976d2',
            weight: 3,
            opacity: 0.7
        }).addTo(map);

        // clear existing list
        if (allMarkers) {
            for(var n=0; n<allMarkers.length; n++) {
                map.removeLayer(allMarkers[n]);
            }
            allMarkers = null
        }
        allMarkers = [];
        // add any frame with observations (map or user added)
        for(var n=0; n<frames.length; n++) {
            const frame = frames[n];
            const hasData = (frame.mapObjs.length>0 || frame.observations.length>0);
            const text = '('+frame.frame+') '+frame.mapObjs+';'+frame.observations;
            var fillColor = 'rgb(255, 255, 0)';
            if(text.search('s:AIL')>=0) fillColor = 'rgb(255, 0, 255)';
            if(frame.observations>0) fillColor = 'rgb(0, 234, 255)';
            if (hasData) {
                const circ = L.circleMarker([frame.lat, frame.long],
                    {
                        color: 'red',
                        weight: 2,
                        fillColor: fillColor,
                        fillOpacity: 0.5,
                        radius: 5,
                        index: frame.nfr
                    }).addTo(map) 
                circ.bindPopup(text);
                circ.on('click', handleMarkerClick);
                allMarkers.push(circ);
            }
        }
        
        // Fit map to route bounds
        map.fitBounds(routePolyline.getBounds(), {
            padding: [50, 50]
        });

        console.log(`Route drawn with ${coordinates.length} points`);
    }

    function handleMarkerClick(e, frameIndex) {
        Table1Controller.handleRowClick( e.target.options.index);
    }

    /**
     * Update current position marker
     */
    function updatePosition(lat, long) {
        if (!isInitialized) return;

        // Remove existing marker
        if (currentMarker) {
            map.removeLayer(currentMarker);
            currentMarker = null;
        }

        // Create custom marker icon (red pin)
        const icon = L.icon({
            iconUrl: 'data:image/svg+xml;base64,' + btoa(`
                <svg xmlns="http://www.w3.org/2000/svg" width="25" height="41" viewBox="0 0 25 41">
                    <path fill="#d32f2f" stroke="#fff" stroke-width="2" d="M12.5,0 C5.6,0 0,5.6 0,12.5 C0,21.9 12.5,41 12.5,41 S25,21.9 25,12.5 C25,5.6 19.4,0 12.5,0 Z"/>
                    <circle cx="12.5" cy="12.5" r="6" fill="#fff"/>
                </svg>
            `),
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [0, -41]
        });

        // Add new marker
        currentMarker = L.marker([lat, long], { icon: icon }).addTo(map);

        // Center map on position with proximity view
        centerOnPosition(lat, long);
    }

    /**
     * Center map on position with configured proximity
     */
    function centerOnPosition(lat, long) {
        if (!isInitialized) return;

        const config = DataManager.getConfig();
        const zoom = config.mapZoom || 15;

        map.setView([lat, long], zoom, {
            animate: true,
            duration: 0.5
        });
    }

    /**
     * Clear all map layers
     */
    function clearMap() {
        if (!isInitialized) return;

        if (routePolyline) {
            map.removeLayer(routePolyline);
            routePolyline = null;
        }

        if (currentMarker) {
            map.removeLayer(currentMarker);
            currentMarker = null;
        }
    }

    /**
     * Get map instance
     */
    function getMap() {
        return map;
    }

    function getMapObj() {
        return mapObj;
    }

    /**
     * Check if map is initialized
     */
    function isReady() {
        return isInitialized;
    }

    // Public API
    return {
        init,
        drawRoute,
        updatePosition,
        centerOnPosition,
        clearMap,
        getMap,
        isReady,
        getMapObj
    };
})();
