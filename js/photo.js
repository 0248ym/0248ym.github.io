// 写真ページ: 写真を宇宙空間に浮かべる。three.js の examples/webgl_points_sprites を元にしている。
// 写真をクリックすると、#photo-list の対応する要素を click() して、Intense で全画面表示する。
import * as THREE from '/lib/three/three.module.min.js';

const items = [ ...document.querySelectorAll( '#photo-list .intense' ) ];

// 見た目の調整用の値
const STAR_BRIGHTNESS = 0.5;			// 星の明るさ (0〜1。1 で真っ白)
const STAR_SIZES = [ 8, 6, 4, 3, 2 ];	// 星の層ごとの大きさ (層の数もこの配列の長さで決まる)
const FOG_DENSITY = 0.0008;				// 霧の濃さ (大きいほど遠くが暗くなる)
const PHOTO_FOG = true;					// 写真にも霧をかけるか (false で遠くの写真も暗くならない)

// 視差効果を減らす設定のときは、自動の動きとカメラの追従を止める
const still = matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

// three.js は WebGL 2 が必須
if ( document.createElement( 'canvas' ).getContext( 'webgl2' ) ) {
	init();
} else {
	document.getElementById( 'no-webgl' ).hidden = false;
}

function init() {

	const camera = new THREE.PerspectiveCamera( 75, innerWidth / innerHeight, 1, 2000 );
	camera.position.z = 1000;

	const scene = new THREE.Scene();
	scene.fog = new THREE.FogExp2( 0x000000, FOG_DENSITY );

	// 背景の星 (サンプルの雪の結晶の画像の代わりに、ぼかした円を描いて使う)
	const starMap = createStarTexture();
	const vertices = [];
	for ( let i = 0; i < 10000; i ++ ) {
		vertices.push( Math.random() * 2000 - 1000, Math.random() * 2000 - 1000, Math.random() * 2000 - 1000 );
	}
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute( 'position', new THREE.Float32BufferAttribute( vertices, 3 ) );

	const stars = STAR_SIZES.map( ( size ) => {
		// depthWrite を切り、写真の奥にある星は写真に隠れるようにする
		const material = new THREE.PointsMaterial( { size, map: starMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true } );
		material.color.setRGB( STAR_BRIGHTNESS, STAR_BRIGHTNESS, STAR_BRIGHTNESS, THREE.SRGBColorSpace );
		const points = new THREE.Points( geometry, material );
		points.rotation.set( Math.random() * 6, Math.random() * 6, Math.random() * 6 );
		scene.add( points );
		return points;
	} );

	// 写真 (1 枚ずつ Sprite にして、原点のまわりに輪のように並べる)
	const photos = new THREE.Group();
	const loader = new THREE.TextureLoader();
	items.forEach( ( el, i ) => {
		const map = loader.load( el.src );
		map.colorSpace = THREE.SRGBColorSpace;
		const sprite = new THREE.Sprite( new THREE.SpriteMaterial( { map, fog: PHOTO_FOG } ) );
		const angle = i / items.length * Math.PI * 2;
		const radius = 400 + Math.random() * 200;
		sprite.position.set( Math.cos( angle ) * radius, Math.random() * 600 - 300, Math.sin( angle ) * radius );
		sprite.scale.set( 200, 200, 1 );
		sprite.userData.el = el;
		photos.add( sprite );
	} );
	scene.add( photos );

	// 縦長の画面では、横幅に収まるように写真の輪ごと (配置と大きさを) 縮める
	function fitPhotos() {
		photos.scale.setScalar( Math.min( 1, camera.aspect ) );
	}
	fitPhotos();

	const renderer = new THREE.WebGLRenderer();
	renderer.setPixelRatio( Math.min( devicePixelRatio, 2 ) );
	renderer.setSize( innerWidth, innerHeight );
	renderer.domElement.id = 'space';
	document.body.appendChild( renderer.domElement );

	// 本文 ([canvas=container]) が canvas の上に重なっているので、イベントは canvas では受けない
	const container = document.querySelector( '[canvas=container]' );
	const raycaster = new THREE.Raycaster();
	const pointer = new THREE.Vector2();
	let mouseX = 0, mouseY = 0;

	function pick( event ) {
		pointer.set( event.clientX / innerWidth * 2 - 1, - event.clientY / innerHeight * 2 + 1 );
		raycaster.setFromCamera( pointer, camera );
		return raycaster.intersectObjects( photos.children )[ 0 ]?.object;
	}

	addEventListener( 'pointermove', ( event ) => {
		if ( ! event.isPrimary ) return;
		mouseX = event.clientX - innerWidth / 2;
		mouseY = event.clientY - innerHeight / 2;
		container.style.cursor = pick( event ) ? 'url("/lib/intense/plus_cursor_min.png") 25 25, pointer' : '';
	} );

	// クリックは本文で受ける (本文の外の Intense の全画面表示のクリックは届かない)
	container.addEventListener( 'click', ( event ) => {
		if ( event.target.closest( 'a' ) ) return;
		// メニューが開いているときは無視する
		if ( document.documentElement.classList.contains( 'menu-open' ) ) return;
		pick( event )?.userData.el.click();
	} );

	addEventListener( 'resize', () => {
		camera.aspect = innerWidth / innerHeight;
		camera.updateProjectionMatrix();
		renderer.setSize( innerWidth, innerHeight );
		fitPhotos();
	} );

	renderer.setAnimationLoop( () => {
		if ( ! still ) {
			const time = Date.now() * 0.00005;
			camera.position.x += ( mouseX - camera.position.x ) * 0.05;
			camera.position.y += ( - mouseY - camera.position.y ) * 0.05;
			stars.forEach( ( points, i ) => points.rotation.y = time * ( i < 4 ? i + 1 : - ( i + 1 ) ) );
			photos.rotation.y = time * 2;
		}
		camera.lookAt( scene.position );
		renderer.render( scene, camera );
	} );

}

function createStarTexture() {
	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const context = canvas.getContext( '2d' );
	const gradient = context.createRadialGradient( 32, 32, 0, 32, 32, 32 );
	gradient.addColorStop( 0, 'rgba(255, 255, 255, 1)' );
	gradient.addColorStop( 0.2, 'rgba(255, 255, 255, 0.8)' );
	gradient.addColorStop( 1, 'rgba(255, 255, 255, 0)' );
	context.fillStyle = gradient;
	context.fillRect( 0, 0, 64, 64 );
	const texture = new THREE.CanvasTexture( canvas );
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}
