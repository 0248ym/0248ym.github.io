// 共通部品 (ヘッダー・メニュー) の読み込みと、メニューの開閉。
// #header に common/header.html、#slidebar に common/slidebar.html を差し込む。
for ( const id of [ 'header', 'slidebar' ] ) {
	const el = document.getElementById( id );
	if ( el ) {
		fetch( '/common/' + id + '.html' ).then( ( res ) => res.text() ).then( ( html ) => el.innerHTML = html );
	}
}

// 開閉の状態は html の menu-open クラスだけで持ち、動きは CSS (css/style.css) で付ける
document.querySelector( '.menu-button' )?.addEventListener( 'click', () => {
	document.documentElement.classList.toggle( 'menu-open' );
} );
