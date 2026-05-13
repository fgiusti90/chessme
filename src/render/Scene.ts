import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class Scene {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly controls: OrbitControls;

  constructor(canvas: HTMLCanvasElement) {
    this.scene.background = new THREE.Color('#1a1410');
    this.scene.fog = new THREE.Fog('#1a1410', 18, 40);

    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 100);
    this.camera.position.set(0, 9, 10);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 22;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.minPolarAngle = 0.1;
    this.controls.rotateSpeed = 0.6;

    this.setupLights();

    window.addEventListener('resize', this.handleResize);
  }

  private setupLights() {
    const hemi = new THREE.HemisphereLight(0xfff0d6, 0x2a1810, 0.5);
    hemi.position.set(0, 20, 0);
    this.scene.add(hemi);

    const ambient = new THREE.AmbientLight(0xffffff, 0.18);
    this.scene.add(ambient);

    const key = new THREE.DirectionalLight(0xfff2dc, 1.6);
    key.position.set(6, 14, 8);
    key.castShadow = true;
    key.shadow.mapSize.width = 2048;
    key.shadow.mapSize.height = 2048;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 40;
    const s = 9;
    key.shadow.camera.left = -s;
    key.shadow.camera.right = s;
    key.shadow.camera.top = s;
    key.shadow.camera.bottom = -s;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xa0c4ff, 0.35);
    fill.position.set(-8, 6, -4);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffd9a0, 0.4);
    rim.position.set(0, 4, -10);
    this.scene.add(rim);
  }

  private handleResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  render() {
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  flipCamera() {
    const t = this.controls.target;
    const p = this.camera.position;
    p.set(-p.x, p.y, -p.z);
    this.camera.lookAt(t);
  }

  dispose() {
    window.removeEventListener('resize', this.handleResize);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
