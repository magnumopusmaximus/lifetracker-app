// Stamina Tracks - GPS Tracking mit Karte
let staminaTracks = JSON.parse(localStorage.getItem('staminaTracks') || '[]');
let isRecording = false;
let currentTrack = null;
let gpsWatchId = null;
let trackPoints = [];
let map = null;
let trackPolyline = null;
let startMarker = null;
let endMarker = null;
let currentLocationMarker = null;

function saveTracksData() {
    localStorage.setItem('staminaTracks', JSON.stringify(staminaTracks));
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function initMap() {
    if (map) return;
    
    const mapContainer = document.getElementById('trackingMap');
    if (!mapContainer) {
        console.error('❌ trackingMap container nicht gefunden!');
        return;
    }
    
    if (!window.L) {
        console.log('📦 Leaflet wird geladen...');
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
        document.head.appendChild(link);
        
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
        script.onload = initMapAfterLeaflet;
        document.head.appendChild(script);
    } else {
        console.log('✅ Leaflet existiert, initialisiere Map');
        initMapAfterLeaflet();
    }
}

function initMapAfterLeaflet() {
    const mapContainer = document.getElementById('trackingMap');
    if (!mapContainer) {
        console.error('❌ Map container nicht gefunden nach Leaflet load');
        return;
    }
    
    if (map) {
        console.log('✅ Map existiert bereits');
        return;
    }
    
    try {
        console.log('🗺️ Erstelle Leaflet Map...');
        map = L.map('trackingMap', {attributionControl: false}).setView([51.505, -0.09], 13);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19}).addTo(map);
        console.log('✅ Map erfolgreich erstellt');
        
        showCurrentLocation();
    } catch (error) {
        console.error('❌ Map Creation Error:', error);
    }
}

function showCurrentLocation() {
    if (!map) {
        console.error('❌ Map existiert nicht für showCurrentLocation');
        return;
    }
    
    console.log('📍 Hole aktuellen Standort...');
    
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                const accuracy = position.coords.accuracy;
                
                console.log(`✅ GPS Standort: ${lat}, ${lon} (±${Math.round(accuracy)}m)`);
                
                if (currentLocationMarker) map.removeLayer(currentLocationMarker);
                
                currentLocationMarker = L.circleMarker([lat, lon], {
                    radius: 12,
                    fillColor: '#4b9cff',
                    color: '#2c5aa0',
                    weight: 3,
                    opacity: 1,
                    fillOpacity: 0.8
                }).addTo(map).bindPopup(`📍 Standort (±${Math.round(accuracy)}m)`);
                
                map.setView([lat, lon], 15);
            },
            (error) => {
                console.error(`❌ GPS Fehler Code ${error.code}: ${error.message}`);
                alert('GPS Fehler: ' + error.message);
            },
            {timeout: 30000, enableHighAccuracy: true, maximumAge: 0}
        );
    } else {
        console.error('❌ Geolocation wird nicht unterstützt');
        alert('GPS wird nicht unterstützt');
    }
}

function initPreviewMap(containerId, track) {
    console.log(`🗺️ Initialisiere Preview Map für ${containerId}`);
    
    if (!window.L) {
        console.log('📦 Leaflet wird für Preview geladen...');
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
        document.head.appendChild(link);
        
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
        script.onload = () => {
            console.log('✅ Leaflet geladen für Preview');
            initPreviewMapAfterLeaflet(containerId, track);
        };
        document.head.appendChild(script);
    } else {
        console.log('✅ Leaflet existiert, erstelle Preview Map');
        initPreviewMapAfterLeaflet(containerId, track);
    }
}

function initPreviewMapAfterLeaflet(containerId, track) {
    console.log(`Creating preview map in ${containerId} with ${track.points.length} points`);
    
    const container = document.getElementById(containerId);
    if (!container) {
        console.error(`❌ Container ${containerId} nicht gefunden!`);
        return;
    }
    
    if (!track.points || track.points.length === 0) {
        console.error(`❌ Track hat keine Punkte!`);
        return;
    }
    
    try {
        const previewMap = L.map(containerId, {
            attributionControl: false,
            zoomControl: false,
            dragging: false,
            touchZoom: false,
            scrollWheelZoom: false
        });
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19}).addTo(previewMap);
        
        const latLngs = track.points.map(p => [p.lat, p.lon]);
        console.log(`Preview: ${latLngs.length} Punkte, erste: ${latLngs[0]}`);
        
        if (latLngs.length === 1) {
            const point = latLngs[0];
            L.circleMarker(point, {
                radius: 8,
                fillColor: '#5eb3ff',
                color: '#4b9cff',
                weight: 2,
                opacity: 1,
                fillOpacity: 0.7
            }).addTo(previewMap);
            previewMap.setView(point, 15);
        } else {
            const polyline = L.polyline(latLngs, {color: '#5eb3ff', weight: 2, opacity: 0.8}).addTo(previewMap);
            
            L.circleMarker(latLngs[0], {
                radius: 5,
                fillColor: '#2ed573',
                color: '#1dd1a1',
                weight: 1,
                opacity: 1,
                fillOpacity: 0.8
            }).addTo(previewMap);
            
            L.circleMarker(latLngs[latLngs.length - 1], {
                radius: 5,
                fillColor: '#ff4757',
                color: '#d63031',
                weight: 1,
                opacity: 1,
                fillOpacity: 0.8
            }).addTo(previewMap);
            
            previewMap.fitBounds(polyline.getBounds(), {padding: [20, 20]});
        }
        
        console.log(`✅ Preview Map erstellt für ${containerId}`);
    } catch (error) {
        console.error(`❌ Preview Map Error: ${error.message}`);
    }
}

function startTracking() {
    if (isRecording) return;
    
    console.log('🟢 START RECORDING');
    
    isRecording = true;
    trackPoints = [];
    currentTrack = {
        id: Date.now(),
        startTime: new Date(),
        endTime: null,
        distance: 0,
        duration: 0,
        points: [],
        avgSpeed: 0
    };
    
    const btn = document.getElementById('startTrackBtn');
    if (btn) {
        btn.textContent = '⏹️ Stop Recording';
        btn.style.background = 'linear-gradient(135deg, #ff4757 0%, #d63031 100%)';
    }
    
    initMap();
    updateTrackingUI();
    
    if (currentLocationMarker && map) {
        map.removeLayer(currentLocationMarker);
        currentLocationMarker = null;
    }
    
    if (navigator.geolocation) {
        console.log('📡 GPS Tracking gestartet...');
        console.log('navigator.geolocation vorhanden:', !!navigator.geolocation);
        gpsWatchId = navigator.geolocation.watchPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                const accuracy = position.coords.accuracy;
                
                console.log(`📍 GPS Position: ${lat.toFixed(6)}, ${lon.toFixed(6)} (Genauigkeit: ±${Math.round(accuracy)}m)`);
                
                // Nur akzeptieren wenn Genauigkeit besser als 50m
                if (accuracy > 300000) {
                    console.log(`⚠️ GPS zu ungenau (${accuracy}m > 50m), ignorieren`);
                    return;
                }
                
                trackPoints.push({lat, lon});
                currentTrack.points = trackPoints;
                
                if (trackPoints.length > 1) {
                    const lastPoint = trackPoints[trackPoints.length - 2];
                    const segmentDistance = calculateDistance(lastPoint.lat, lastPoint.lon, lat, lon);
                    
                    if (segmentDistance < 0.5) { // Max 500m pro Segment
                        currentTrack.distance += segmentDistance;
                        console.log(`✅ Distanz: +${segmentDistance.toFixed(4)}km, Total: ${currentTrack.distance.toFixed(3)}km`);
                    } else {
                        console.log(`⚠️ Ignoriere großen Sprung: ${segmentDistance.toFixed(3)}km`);
                    }
                }
                
                updateMapWithTrack();
                updateTrackingUI();
            },
            (error) => {
                console.error(`❌ GPS Error Code ${error.code}: ${error.message}`);
            },
            {
                enableHighAccuracy: true,
                maximumAge: 0,
                timeout: 30000
            }
        );
    } else {
        console.error('❌ Geolocation wird nicht unterstützt');
    }
}

function updateMapWithTrack() {
    if (!map || !currentTrack || trackPoints.length === 0) {
        console.log('⚠️ Map nicht bereit oder keine Punkte');
        return;
    }
    
    console.log(`🗺️ Update Map mit ${trackPoints.length} Punkten`);
    
    if (trackPolyline) map.removeLayer(trackPolyline);
    if (startMarker) map.removeLayer(startMarker);
    if (endMarker) map.removeLayer(endMarker);
    
    const latLngs = trackPoints.map(p => [p.lat, p.lon]);
    trackPolyline = L.polyline(latLngs, {color: '#5eb3ff', weight: 3, opacity: 0.8}).addTo(map);
    
    startMarker = L.circleMarker([trackPoints[0].lat, trackPoints[0].lon], {
        radius: 6, fillColor: '#2ed573', color: '#1dd1a1', weight: 2, opacity: 1, fillOpacity: 0.8
    }).addTo(map).bindPopup('Start');
    
    const lastPoint = trackPoints[trackPoints.length - 1];
    endMarker = L.circleMarker([lastPoint.lat, lastPoint.lon], {
        radius: 6, fillColor: '#ff4757', color: '#d63031', weight: 2, opacity: 1, fillOpacity: 0.8
    }).addTo(map).bindPopup('Aktuelle Position');
    
    try {
        map.fitBounds(trackPolyline.getBounds(), {padding: [50, 50]});
    } catch (e) {
        console.log('⚠️ fitBounds error (wahrscheinlich nur 1 Punkt):', e.message);
    }
}

function stopTracking() {
    if (!isRecording) return;
    
    console.log('🔴 STOP RECORDING');
    
    isRecording = false;
    if (gpsWatchId) navigator.geolocation.clearWatch(gpsWatchId);
    
    currentTrack.endTime = new Date();
    currentTrack.duration = (currentTrack.endTime - currentTrack.startTime) / 1000 / 60;
    currentTrack.avgSpeed = currentTrack.distance > 0 ? (currentTrack.distance / (currentTrack.duration / 60)) : 0;
    
    console.log(`📊 Track Stats:`, {
        distance: currentTrack.distance.toFixed(3),
        duration: currentTrack.duration.toFixed(2),
        avgSpeed: currentTrack.avgSpeed.toFixed(2),
        points: trackPoints.length
    });
    
    staminaTracks.push(currentTrack);
    saveTracksData();
    
    const btn = document.getElementById('startTrackBtn');
    if (btn) {
        btn.textContent = '🎯 Start Recording';
        btn.style.background = 'linear-gradient(135deg, #5eb3ff 0%, #4b9cff 100%)';
    }
    
    renderTracks();
    currentTrack = null;
    trackPoints = [];
}

function updateTrackingUI() {
    const display = document.getElementById('trackingDisplay');
    if (!display || !currentTrack) return;
    
    const elapsedMinutes = (Date.now() - currentTrack.startTime) / 1000 / 60;
    const elapsedSeconds = Math.round(((Date.now() - currentTrack.startTime) / 1000) % 60);
    const hours = Math.floor(elapsedMinutes / 60);
    const mins = Math.floor(elapsedMinutes % 60);
    const speed = elapsedMinutes > 0 ? (currentTrack.distance / (elapsedMinutes / 60)).toFixed(1) : '0.0';
    const points = trackPoints.length;
    
    display.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; padding: 12px; background: rgba(94, 179, 255, 0.1); border-radius: 8px; border: 2px solid #5eb3ff; margin-bottom: 10px;">
            <div style="text-align: center;">
                <div style="color: #8b8b9e; font-size: 11px; font-weight: 600;">KM</div>
                <div style="color: #5eb3ff; font-size: 18px; font-weight: 700;">${currentTrack.distance.toFixed(2)}</div>
            </div>
            <div style="text-align: center;">
                <div style="color: #8b8b9e; font-size: 11px; font-weight: 600;">ZEIT</div>
                <div style="color: #5eb3ff; font-size: 18px; font-weight: 700;">${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(elapsedSeconds).padStart(2, '0')}</div>
            </div>
            <div style="text-align: center;">
                <div style="color: #8b8b9e; font-size: 11px; font-weight: 600;">KM/H</div>
                <div style="color: #5eb3ff; font-size: 18px; font-weight: 700;">${speed}</div>
            </div>
        </div>

    `;
    
    if (isRecording) {
        setTimeout(updateTrackingUI, 1000);
    }
}

function deleteTrack(id) {
    if (confirm('Track wirklich löschen?')) {
        staminaTracks = staminaTracks.filter(t => t.id !== id);
        saveTracksData();
        renderTracks();
    }
}

function viewTrackOnMap(id) {
    console.log(`👁️ Zeige Track ${id} auf Karte`);
    
    const track = staminaTracks.find(t => t.id === id);
    if (!track) {
        console.error(`❌ Track ${id} nicht gefunden`);
        alert('Track nicht gefunden');
        return;
    }
    
    if (!track.points || track.points.length === 0) {
        console.log(`⚠️ Track hat keine Punkte (alte Aufnahme vor Update)`);
        return;
    }
    
    console.log(`✅ Track hat ${track.points.length} Punkte`);
    
    if (!map) {
        initMap();
    }
    
    setTimeout(() => {
        if (!map) {
            console.error('❌ Map konnte nicht erstellt werden');
            return;
        }
        
        console.log('✅ Map existiert, zeichne Track');
        
        map.eachLayer((layer) => {
            if (layer instanceof L.Polyline || layer instanceof L.CircleMarker) {
                map.removeLayer(layer);
            }
        });
            
            const latLngs = track.points.map(p => [p.lat, p.lon]);
            console.log(`Erste Position: ${latLngs[0]}, Letzte: ${latLngs[latLngs.length - 1]}`);
            
            if (latLngs.length === 1) {
                const point = latLngs[0];
                L.circleMarker(point, {
                    radius: 15,
                    fillColor: '#5eb3ff',
                    color: '#4b9cff',
                    weight: 3,
                    opacity: 1,
                    fillOpacity: 0.7
                }).addTo(map).bindPopup('Position');
                map.setView(point, 16);
            } else {
                const polyline = L.polyline(latLngs, {color: '#5eb3ff', weight: 3, opacity: 0.8}).addTo(map);
                
                L.circleMarker(latLngs[0], {
                    radius: 8,
                    fillColor: '#2ed573',
                    color: '#1dd1a1',
                    weight: 2,
                    opacity: 1,
                    fillOpacity: 0.8
                }).addTo(map).bindPopup('Start');
                
                L.circleMarker(latLngs[latLngs.length - 1], {
                    radius: 8,
                    fillColor: '#ff4757',
                    color: '#d63031',
                    weight: 2,
                    opacity: 1,
                    fillOpacity: 0.8
                }).addTo(map).bindPopup('Ende');
                
                map.fitBounds(polyline.getBounds(), {padding: [50, 50]});
            }
            
            console.log('✅ Track gezeichnet');
    }, 300);
}

function renderTracks() {
    const container = document.getElementById('staminaryTracksContent');
    if (!container) {
        console.error('❌ staminaryTracksContent nicht gefunden!');
        return;
    }
    
    console.log(`📋 Render ${staminaTracks.length} Tracks`);
    
    if (staminaTracks.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 20px; color: #8b8b9e;">🏃 Noch keine Tracks</div>';
        return;
    }
    
    container.innerHTML = '';
    
    staminaTracks.forEach(track => {
        const startDate = new Date(track.startTime);
        const dateStr = startDate.toLocaleDateString('de-DE');
        const hours = Math.floor(track.duration / 60);
        const mins = Math.floor(track.duration % 60);
        const timeStr = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
        const previewId = `preview-${track.id}`;
        
        const html = `
            <div style="padding: 14px; background: #3f3f3f; border: 2px solid #444444; border-radius: 12px; margin-bottom: 12px;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
                    <div>
                        <div style="color: #fff; font-size: 15px; font-weight: 700;">${dateStr}</div>
                        <div style="color: #8b8b9e; font-size: 12px; margin-top: 2px;">${startDate.toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'})}</div>
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button onclick="viewTrackOnMap(${track.id})" style="background: #2c2c2c; border: none; color: #5eb3ff; width: 32px; height: 32px; border-radius: 8px; cursor: pointer;">🗺️</button>
                        <button onclick="deleteTrack(${track.id})" style="background: #2c2c2c; border: none; color: #ff4757; width: 32px; height: 32px; border-radius: 8px; cursor: pointer;">🗑️</button>
                    </div>
                </div>
                
                <div id="${previewId}" style="width: 100%; height: 150px; border-radius: 8px; margin-bottom: 10px; background: #2a2a2a; border: 1px solid #444444;"></div>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px;">
                    <div style="padding: 10px; background: #383838; border: 2px solid #5c5c5c; border-radius: 8px; text-align: center;">
                        <div style="color: #8b8b9e; font-size: 10px; margin-bottom: 4px;">DISTANCE</div>
                        <div style="color: #5eb3ff; font-size: 15px; font-weight: 700;">${track.distance.toFixed(2)} km</div>
                    </div>
                    <div style="padding: 10px; background: #383838; border: 2px solid #5c5c5c; border-radius: 8px; text-align: center;">
                        <div style="color: #8b8b9e; font-size: 10px; margin-bottom: 4px;">TIME</div>
                        <div style="color: #5eb3ff; font-size: 15px; font-weight: 700;">${timeStr}</div>
                    </div>
                    <div style="padding: 10px; background: #383838; border: 2px solid #5c5c5c; border-radius: 8px; text-align: center;">
                        <div style="color: #8b8b9e; font-size: 10px; margin-bottom: 4px;">AVG SPEED</div>
                        <div style="color: #5eb3ff; font-size: 15px; font-weight: 700;">${track.avgSpeed.toFixed(2)} km/h</div>
                    </div>
                </div>
            </div>
        `;
        container.innerHTML += html;
    });
    
    console.log(`📍 Initialisiere ${staminaTracks.length} Preview Maps`);
    staminaTracks.forEach(track => {
        const previewId = `preview-${track.id}`;
        setTimeout(() => {
            console.log(`Init preview: ${previewId}`);
            initPreviewMap(previewId, track);
        }, 100);
    });
}

function showStaminaTracksModal() {
    const modal = document.getElementById('staminaryTracksModal');
    if (!modal) {
        console.error('❌ Modal nicht gefunden!');
        return;
    }
    
    console.log('📂 Öffne Stamina Tracks Modal');
    modal.classList.add('show');
    
    setTimeout(() => {
        console.log('Initialisiere Modal Content...');
        initMap();
        renderTracks();
    }, 300);
}

function closeStaminaTracksModal() {
    if (isRecording) {
        if (confirm('Recording noch aktiv! Wirklich beenden?')) {
            stopTracking();
        } else {
            return;
        }
    }
    
    const modal = document.getElementById('staminaryTracksModal');
    if (modal) modal.classList.remove('show');
}

console.log('✅ stamina-tracks.js geladen mit Debug Logs!');