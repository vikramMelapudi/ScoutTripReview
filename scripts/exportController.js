// Export Controller - Export analytics data to CSV

const ExportController = (function() {
    'use strict';

    /**
     * Initialize export controller
     */
    function init() {
        // No initialization needed
    }

    /**
     * Export analytics data to CSV
     */
    function exportToCSV() {
        const frames = DataManager.getAllFrames();

        if (frames.length === 0) {
            alert('No data to export');
            return;
        }

        try {
            // Generate CSV content
            const csvContent = generateCSV(frames);

            // Download file
            downloadCSV(csvContent);

            console.log('CSV export successful');
        } catch (error) {
            console.error('Error exporting CSV:', error);
            alert('Error exporting data. Please try again.');
        }
    }

    /**
     * Generate CSV content from frames
     */
    function generateCSV(frames) {
        // Header row
        const header = ',nfr,frame,lat,long,ocr,mapObjs,nMapObjs\n';

        // Data rows
        const rows = frames.map((frame, index) => {
            // Merge mapObjs (from CSV) with user-added observations
            const allMapObjs = [...frame.mapObjs];

            // Add user observations to mapObjs
            if (frame.observations && frame.observations.length > 0) {
                frame.observations.forEach(obs => {
                    allMapObjs.push(obs.type);
                });
            }

            // Format mapObjs as JSON array with single quotes
            const mapObjsStr = JSON.stringify(allMapObjs).replace(/"/g, "'");

            // Calculate total count
            const totalCount = allMapObjs.length;

            // Build row
            const parts = [
                index,
                frame.nfr,
                frame.frame,
                frame.lat,
                frame.long,
                frame.ocr,
                mapObjsStr,
                totalCount
            ];

            return parts.join(',');
        });

        return header + rows.join('\n');
    }

    /**
     * Download CSV file
     */
    function downloadCSV(csvContent) {
        // Create blob
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

        // Create download link
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        // Generate filename with timestamp
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
        const filename = `analytics_${timestamp}.csv`;

        link.href = url;
        link.download = filename;
        link.style.display = 'none';

        // Trigger download
        document.body.appendChild(link);
        link.click();

        // Cleanup
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        console.log(`Downloaded: ${filename}`);
    }

    /**
     * Export to JSON (optional feature)
     */
    function exportToJSON() {
        const frames = DataManager.getAllFrames();

        if (frames.length === 0) {
            alert('No data to export');
            return;
        }

        try {
            // Generate JSON content
            const jsonContent = JSON.stringify(frames, null, 2);

            // Create blob
            const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });

            // Create download link
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);

            // Generate filename with timestamp
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
            const filename = `analytics_${timestamp}.json`;

            link.href = url;
            link.download = filename;
            link.style.display = 'none';

            // Trigger download
            document.body.appendChild(link);
            link.click();

            // Cleanup
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            console.log(`Downloaded: ${filename}`);
        } catch (error) {
            console.error('Error exporting JSON:', error);
            alert('Error exporting data. Please try again.');
        }
    }

    // Public API
    return {
        init,
        exportToCSV,
        exportToJSON
    };
})();
