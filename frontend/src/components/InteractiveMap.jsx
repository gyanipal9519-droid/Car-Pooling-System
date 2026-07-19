import React, { useEffect, useState, useRef } from 'react';
import { MapPin, Navigation, Compass } from 'lucide-react';

const InteractiveMap = ({ originName, destinationName }) => {
  const [carProgress, setCarProgress] = useState(0);
  const [googleMapLoaded, setGoogleMapLoaded] = useState(false);
  const mapRef = useRef(null);

  // Check if Google Maps is loaded
  useEffect(() => {
    if (window.google && window.google.maps) {
      setGoogleMapLoaded(true);
    }
  }, []);

  // SVG Custom Route Animation Loop
  useEffect(() => {
    let animationFrame;
    const animate = () => {
      setCarProgress((prev) => (prev >= 100 ? 0 : prev + 0.15));
      animationFrame = requestAnimationFrame(animate);
    };
    if (!googleMapLoaded) {
      animationFrame = requestAnimationFrame(animate);
    }
    return () => cancelAnimationFrame(animationFrame);
  }, [googleMapLoaded]);

  // Google Maps Instance Setup
  useEffect(() => {
    if (googleMapLoaded && mapRef.current && originName && destinationName) {
      try {
        const geocoder = new window.google.maps.Geocoder();
        const map = new window.google.maps.Map(mapRef.current, {
          zoom: 12,
          center: { lat: 37.7749, lng: -122.4194 }, // Default San Francisco
          styles: [
            { elementType: "geometry", stylers: [{ color: "#242f3e" }] },
            { elementType: "labels.text.stroke", stylers: [{ color: "#242f3e" }] },
            { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
            {
              featureType: "administrative.locality",
              elementType: "labels.text.fill",
              stylers: [{ color: "#d59563" }],
            },
            {
              featureType: "poi",
              elementType: "labels.text.fill",
              stylers: [{ color: "#d59563" }],
            },
            {
              featureType: "road",
              elementType: "geometry",
              stylers: [{ color: "#38414e" }],
            },
            {
              featureType: "road",
              elementType: "geometry.stroke",
              stylers: [{ color: "#212a37" }],
            },
            {
              featureType: "road",
              elementType: "labels.text.fill",
              stylers: [{ color: "#9ca5b3" }],
            },
            {
              featureType: "water",
              elementType: "geometry",
              stylers: [{ color: "#17263c" }],
            },
          ],
        });

        const directionsService = new window.google.maps.DirectionsService();
        const directionsRenderer = new window.google.maps.DirectionsRenderer({
          map: map,
          polylineOptions: {
            strokeColor: "#6366f1",
            strokeWeight: 5,
          },
        });

        directionsService.route(
          {
            origin: originName,
            destination: destinationName,
            travelMode: window.google.maps.TravelMode.DRIVING,
          },
          (result, status) => {
            if (status === window.google.maps.DirectionsStatus.OK) {
              directionsRenderer.setDirections(result);
            } else {
              console.error("Directions request failed due to " + status);
            }
          }
        );
      } catch (err) {
        console.error("Google Maps setup failed:", err);
      }
    }
  }, [googleMapLoaded, originName, destinationName]);

  // Fallback SVG Path coordinate calculations
  // Simulate a path from (80, 220) to (320, 80)
  const pathData = "M 80 220 Q 200 240 220 130 T 320 80";
  
  // Calculate point on path for car icon
  const getPointAtProgress = (progress) => {
    // Basic bezier curve approximation for visual car movement
    const t = progress / 100;
    const x = (1 - t) * (1 - t) * 80 + 2 * (1 - t) * t * 200 + t * t * 320;
    const y = (1 - t) * (1 - t) * 220 + 2 * (1 - t) * t * 130 + t * t * 80;
    return { x, y };
  };

  const carPos = getPointAtProgress(carProgress);

  if (googleMapLoaded) {
    return (
      <div className="map-container" style={{ height: "100%", minHeight: "350px" }}>
        <div ref={mapRef} style={{ width: "100%", height: "100%" }} />
        <div className="map-overlay glass-card" style={{ background: "rgba(15, 23, 42, 0.85)" }}>
          <span className="badge badge-success">Google Maps Active</span>
        </div>
      </div>
    );
  }

  // Neon SVG Mock Map
  return (
    <div className="map-container relative">
      <svg className="map-svg" viewBox="0 0 400 300">
        <defs>
          <linearGradient id="routeGradient" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {[30, 60, 90, 120, 150, 180, 210, 240, 270].map((x) => (
          <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="300" className="map-grid-line" />
        ))}
        {[30, 60, 90, 120, 150, 180, 210, 240, 270].map((y) => (
          <line key={`h-${y}`} x1="0" y1={y} x2="400" y2={y} className="map-grid-line" />
        ))}

        {/* Background route line shadows */}
        <path d={pathData} className="map-path-bg" />

        {/* Route line */}
        <path d={pathData} className="map-path" stroke="url(#routeGradient)" />

        {/* Animated car */}
        <g transform={`translate(${carPos.x - 10}, ${carPos.y - 10})`}>
          <circle cx="10" cy="10" r="8" className="map-car" />
          <Navigation size={12} className="logo-icon" style={{ transform: "rotate(45deg)", position: "absolute", left: 4, top: 4, stroke: "#fff" }} />
        </g>

        {/* Origin Pin */}
        <g transform="translate(80, 220)" className="map-marker">
          <circle cx="0" cy="0" r="10" fill="rgba(99, 102, 241, 0.2)" className="marker-pulse" />
          <circle cx="0" cy="0" r="4" fill="#6366f1" />
          <foreignObject x="-10" y="-30" width="20" height="20">
            <MapPin size={18} color="#6366f1" />
          </foreignObject>
        </g>

        {/* Destination Pin */}
        <g transform="translate(320, 80)" className="map-marker">
          <circle cx="0" cy="0" r="10" fill="rgba(16, 185, 129, 0.2)" className="marker-pulse" />
          <circle cx="0" cy="0" r="4" fill="#10b981" />
          <foreignObject x="-10" y="-30" width="20" height="20">
            <MapPin size={18} color="#10b981" />
          </foreignObject>
        </g>
      </svg>

      <div className="map-overlay glass-card" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <p style={{ fontWeight: 600, fontSize: '0.85rem' }}>Route Simulator</p>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            {originName || 'Origin'} ➔ {destinationName || 'Destination'}
          </p>
          <div style={{ display: 'flex', gap: '8px', marginTop: '4px', fontSize: '0.7rem' }}>
            <span className="badge badge-primary">ETA: ~45 mins</span>
            <span className="badge badge-success">38.2 miles</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InteractiveMap;
