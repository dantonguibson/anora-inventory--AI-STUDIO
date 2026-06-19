/**
 * Helper utilities for the GESTÃO DE TI ANORA application
 */

// Export an array of objects to CSV format and trigger download
export function exportToCSV(data: any[], filename: string) {
  if (!data || !data.length) return;
  
  // Extract headers
  const headers = Object.keys(data[0]);
  const csvRows = [];
  
  // Header row
  csvRows.push(headers.join(","));
  
  // Data rows
  for (const row of data) {
    const values = headers.map(header => {
      const val = row[header];
      const escaped = ("" + (val === undefined || val === null ? "" : val)).replace(/"/g, '\\"');
      return `"${escaped}"`;
    });
    csvRows.push(values.join(","));
  }
  
  const csvContent = "\uFEFF" + csvRows.join("\n"); // Unicode BOM for Excel Excel Portuguese support
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Generate an elegant SVG representation of a qr-code mock containing standard data
export function generateMockQRCode(dataString: string): string {
  // Returns a nice QR code looking SVG matching the given data string
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%" shape-rendering="crispEdges">
    <rect width="100" height="100" fill="white"/>
    <!-- Position Detection Patterns -->
    <rect x="5" y="5" width="25" height="25" fill="black"/>
    <rect x="10" y="10" width="15" height="15" fill="white"/>
    <rect x="13" y="13" width="9" height="9" fill="black"/>
    
    <rect x="70" y="5" width="25" height="25" fill="black"/>
    <rect x="75" y="10" width="15" height="15" fill="white"/>
    <rect x="78" y="13" width="9" height="9" fill="black"/>
    
    <rect x="5" y="70" width="25" height="25" fill="black"/>
    <rect x="10" y="75" width="15" height="15" fill="white"/>
    <rect x="13" y="78" width="9" height="9" fill="black"/>
    
    <!-- Alignment Pattern -->
    <rect x="73" y="73" width="9" height="9" fill="black"/>
    <rect x="75" y="75" width="5" height="5" fill="white"/>
    <rect x="77" y="77" width="1" height="1" fill="black"/>
    
    <!-- Pseudorandom bits determined by hash of string to keep it stable -->
    <path d="${hashToQRPaths(dataString)}" fill="black"/>
  </svg>`;
}

function hashToQRPaths(str: string): string {
  // Quick hash function to build random patterns
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  
  let paths = "";
  // Draw random pixels on a 15x15 inner grid, avoiding the corner detection zones
  for (let r = 0; r < 20; r++) {
    for (let c = 0; c < 20; c++) {
      // Avoid corners
      if (r < 7 && c < 7) continue;
      if (r < 7 && c > 12) continue;
      if (r > 12 && c < 7) continue;
      
      const val = Math.abs(Math.sin(hash + r * 13 + c * 37));
      if (val > 0.48) {
        const x = 5 + (r * 4.5);
        const y = 5 + (c * 4.5);
        paths += `M${x.toFixed(1)},${y.toFixed(1)} h4.5 v4.5 h-4.5 z `;
      }
    }
  }
  return paths;
}
