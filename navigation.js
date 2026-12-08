import { OrbitControls } from 'https://unpkg.com/three@0.160.0/examples/jsm/controls/OrbitControls.js';

export function createNavigation(camera, renderer) {

    const controls = new OrbitControls(
        camera,
        renderer.domElement
    );

    // Smooth movement
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    // Zoom
    controls.enableZoom = true;
    controls.zoomSpeed = 0.35;

    // Rotate
    controls.enableRotate = true;

    // Pan
    controls.enablePan = true;

    // Limits
    controls.minDistance = 5;
    controls.maxDistance = 300;

    controls.maxPolarAngle = Math.PI / 2.05;

    return controls;
}