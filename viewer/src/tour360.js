// tour360.js
// ─────────────────────────────────────────────────────────────────────────────
// V1 — the GUARANTEED baseline. A multi-room 360° walkthrough built from ordinary
// panorama photos. Works on every phone, needs no GPU, never "fails" the way a
// splat can on glass/mirrors/dark rooms. This is what an agent can always share.
//
// Built on Photo Sphere Viewer + its Virtual Tour plugin: each ROOM is a node,
// and HOTSPOTS (the arrows on the floor) are links between nodes. Click an arrow
// → you "walk" into the next room.
// ─────────────────────────────────────────────────────────────────────────────

import { Viewer } from '@photo-sphere-viewer/core';
import { VirtualTourPlugin } from '@photo-sphere-viewer/virtual-tour-plugin';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';

import '@photo-sphere-viewer/core/index.css';
import '@photo-sphere-viewer/virtual-tour-plugin/index.css';
import '@photo-sphere-viewer/markers-plugin/index.css';

import { generatePlaceholderPanorama } from './placeholder.js';

// Turn one room from tour.json into a Virtual Tour "node".
// If the room has no real "panorama" path yet, we generate a placeholder so the
// tour still runs. Links carry a yaw (compass angle, e.g. "90deg" = to the right)
// telling the plugin where on the floor to plant the arrow into that room.
function roomToNode(room) {
  return {
    id: room.id,
    panorama: room.panorama || generatePlaceholderPanorama(room.name || room.id),
    name: room.name || room.id,
    links: (room.links || []).map((link) => ({
      nodeId: link.to,
      position: { yaw: link.yaw ?? 0, pitch: link.pitch ?? '-10deg' },
    })),
  };
}

// container: the DOM element to render into
// config:    the parsed tour.json
// hooks:     { onReady, onError } — onReady fires once the first room is on screen
// returns:   the Viewer instance (so main.js can dispose it on mode switch)
//
// NOTE: we do NOT pass `panorama` in the constructor. With the VirtualTour plugin
// the plugin owns panorama loading; the "first room is visible" signal is the
// plugin's `node-changed` event, not the core `ready` event.
export function startTour360(container, config, { onReady, onError } = {}) {
  const rooms = config.rooms || [];
  if (rooms.length === 0) {
    throw new Error('tour.json has no rooms — add at least one room to the 360 tour.');
  }

  // PSV v5 registers plugins in the constructor (there is no addPlugin method).
  const viewer = new Viewer({
    container,
    navbar: false, // we use our own HUD; hotspot arrows handle navigation
    defaultZoomLvl: 0,
    touchmoveTwoFingers: false,
    mousewheelCtrlKey: false,
    loadingTxt: 'Loading room…',
    plugins: [
      MarkersPlugin,
      [
        VirtualTourPlugin,
        {
          positionMode: 'manual', // we place links by yaw/pitch, not GPS
          renderMode: '3d', // arrows lie flat on the floor — reads as "walk here"
          transitionOptions: { showLoader: true, speed: '12rpm', rotation: true, effect: 'fade' },
        },
      ],
    ],
  });

  // Surface a failed panorama load instead of hanging on the loader forever.
  viewer.addEventListener('panorama-error', (e) => onError?.(e.panorama ?? e));

  const tour = viewer.getPlugin(VirtualTourPlugin);
  // Fires every time we land in a room; the first one means "tour is visible".
  let firstNode = true;
  tour.addEventListener('node-changed', () => {
    if (firstNode) {
      firstNode = false;
      onReady?.();
    }
  });

  const nodes = rooms.map(roomToNode);
  const startId = config.startRoom || rooms[0].id;
  // setNodes -> setCurrentNode loads the first room and triggers node-changed.
  Promise.resolve(tour.setNodes(nodes, startId)).catch((err) => onError?.(err));

  return viewer;
}
