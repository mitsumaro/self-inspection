// デフォルトのカテゴリとチェック項目
// 初回起動時に localStorage へ投入される。以降は「項目管理」画面で自由に編集できる。

export const defaultCategories = [
  { id: 'cat-img', name: 'HTML: 画像・メディア' },
  { id: 'cat-link', name: 'HTML: リンク・ボタン' },
  { id: 'cat-form', name: 'HTML: フォーム' },
  { id: 'cat-head', name: 'HTML: head・メタ' },
  { id: 'cat-css', name: 'CSS' },
  { id: 'cat-js', name: 'JS・読み込み' },
];

export const defaultItems = [
  // ---- 画像・メディア ----
  {
    id: 'img-lazy', categoryId: 'cat-img',
    title: 'ファーストビュー外の img に loading="lazy"',
    description: '初期表示に不要な画像を遅延読み込みして表示速度を改善する。ファーストビュー内(LCP候補)の画像には付けない。',
    code: '<img src="photo.jpg" loading="lazy" alt="...">',
    link: 'https://developer.mozilla.org/ja/docs/Web/HTML/Element/img#loading',
  },
  {
    id: 'img-fetchpriority', categoryId: 'cat-img',
    title: 'LCPになる画像に fetchpriority="high"',
    description: 'メインビジュアルなど最初に見える最重要画像は優先的に読み込む。loading="lazy" とは併用しない。',
    code: '<img src="hero.jpg" fetchpriority="high" alt="...">',
    link: 'https://developer.mozilla.org/ja/docs/Web/API/HTMLImageElement/fetchPriority',
  },
  {
    id: 'img-size', categoryId: 'cat-img',
    title: 'img に width / height 属性',
    description: 'アスペクト比が事前に確保され、読み込み時のレイアウトシフト(CLS)を防ぐ。表示サイズはCSSで変えてよく、属性値は画像の実寸で書く。',
    code: '<img src="..." width="800" height="450" alt="...">',
    link: '',
  },
  {
    id: 'img-alt', categoryId: 'cat-img',
    title: 'img の alt(装飾画像は alt="")',
    description: '意味のある画像は内容を説明するテキストを、装飾目的の画像は空の alt="" を付ける。alt属性そのものの省略はNG。',
    code: '<img src="deco.png" alt="">',
    link: '',
  },
  {
    id: 'img-decoding', categoryId: 'cat-img',
    title: 'img に decoding="async"',
    description: '画像のデコードを非同期化して描画のブロックを軽減する。写真などサイズの大きい画像に有効。',
    code: '<img src="photo.jpg" decoding="async" alt="...">',
    link: '',
  },
  {
    id: 'iframe-lazy', categoryId: 'cat-img',
    title: 'iframe埋め込みに loading="lazy" と title',
    description: 'YouTube・Googleマップなどの埋め込みは重いので遅延読み込みにする。内容がわかる title も付ける。',
    code: '<iframe src="..." loading="lazy" title="Google マップ: 店舗所在地"></iframe>',
    link: '',
  },
  {
    id: 'video-autoplay', categoryId: 'cat-img',
    title: 'video の autoplay に muted / playsinline',
    description: '自動再生には muted が必須。iOS Safari でインライン再生させるには playsinline も必要。',
    code: '<video autoplay muted playsinline loop src="bg.mp4"></video>',
    link: '',
  },

  // ---- リンク・ボタン ----
  {
    id: 'link-noopener', categoryId: 'cat-link',
    title: 'target="_blank" に rel="noopener"',
    description: 'window.opener 経由でリンク元ページを操作される攻撃(タブナビング)を防ぐ。最近のブラウザは暗黙で noopener だが明示しておくのが安全。',
    code: '<a href="https://example.com" target="_blank" rel="noopener noreferrer">外部サイト</a>',
    link: '',
  },
  {
    id: 'link-blank-policy', categoryId: 'cat-link',
    title: '外部リンクだけ target="_blank" になっているか',
    description: 'サイト内遷移に _blank が紛れていないか、逆に外部サイトが同タブ遷移になっていないか。案件の方針と一致しているか確認する。',
    code: '',
    link: '',
  },
  {
    id: 'link-tel', categoryId: 'cat-link',
    title: '電話番号リンクは href="tel:" 形式',
    description: 'tel: の番号はハイフンなしで書く。PC では無効化する場合、その実装(pointer-events 制御など)も確認する。',
    code: '<a href="tel:0312345678">03-1234-5678</a>',
    link: '',
  },
  {
    id: 'link-button', categoryId: 'cat-link',
    title: 'JSで動くUIは a ではなく button',
    description: 'モーダルを開く・メニューを開閉するなどページ遷移しない操作は href="#" のアンカーではなく button を使う。',
    code: '<button type="button" class="menu-toggle">メニュー</button>',
    link: '',
  },
  {
    id: 'button-type', categoryId: 'cat-link',
    title: 'button に type 属性を明示',
    description: 'form 内の button はデフォルトで type="submit" になり、意図しない送信を起こす。すべての button に type を明示する。',
    code: '<button type="button">開く</button>\n<button type="submit">送信する</button>',
    link: '',
  },
  {
    id: 'link-empty', categoryId: 'cat-link',
    title: 'href の入れ忘れ・仮リンクが残っていないか',
    description: 'href="" や href="#" のまま残っているリンク、リンク先の間違いがないか。全ページのリンクを一巡して確認する。',
    code: '',
    link: '',
  },

  // ---- フォーム ----
  {
    id: 'input-type', categoryId: 'cat-form',
    title: 'input に適切な type',
    description: 'email / tel / url / number / search を用途に合わせて指定する。スマホで最適なキーボードが表示される。',
    code: '<input type="email" name="email">',
    link: '',
  },
  {
    id: 'input-autocomplete', categoryId: 'cat-form',
    title: 'input に autocomplete 属性',
    description: 'name / email / tel / postal-code などを指定すると、ブラウザの自動補完が正しく効いて入力の手間が減る。',
    code: '<input type="text" name="name" autocomplete="name">',
    link: 'https://developer.mozilla.org/ja/docs/Web/HTML/Attributes/autocomplete',
  },
  {
    id: 'label-for', categoryId: 'cat-form',
    title: 'label と入力欄の紐付け',
    description: 'label の for と input の id を対応させる(または label で包む)。ラベルをタップしても入力欄にフォーカスでき、タップ領域が広がる。',
    code: '<label for="email">メールアドレス</label>\n<input type="email" id="email" name="email">',
    link: '',
  },
  {
    id: 'input-required', categoryId: 'cat-form',
    title: '必須項目に required とエラー表示',
    description: 'HTML側の required 指定と、送信時のエラー表示・必須マークの見た目が一致しているか確認する。',
    code: '<input type="text" name="name" required>',
    link: '',
  },
  {
    id: 'inputmode', categoryId: 'cat-form',
    title: '数値入力に inputmode="numeric"',
    description: '郵便番号や認証コードは type="number" より type="text" + inputmode="numeric" が扱いやすい(先頭0が消えない・スピナーが出ない)。',
    code: '<input type="text" inputmode="numeric" autocomplete="one-time-code">',
    link: '',
  },

  // ---- head・メタ ----
  {
    id: 'meta-viewport', categoryId: 'cat-head',
    title: 'meta viewport の設定',
    description: '基本形は width=device-width, initial-scale=1。user-scalable=no や maximum-scale=1 でズームを殺していないか。',
    code: '<meta name="viewport" content="width=device-width, initial-scale=1">',
    link: '',
  },
  {
    id: 'title-unique', categoryId: 'cat-head',
    title: 'title がページごとに固有',
    description: '下層ページがすべて同じ title になっていないか。「ページ名 | サイト名」のような命名規則が統一されているか。',
    code: '<title>会社概要 | 株式会社サンプル</title>',
    link: '',
  },
  {
    id: 'meta-description', categoryId: 'cat-head',
    title: 'meta description',
    description: 'ページごとに固有の説明文を書く。検索結果のスニペットに使われる。',
    code: '<meta name="description" content="ページの説明文">',
    link: '',
  },
  {
    id: 'ogp', categoryId: 'cat-head',
    title: 'OGPタグ一式',
    description: 'og:title / og:description / og:image(絶対URL・1200x630推奨)/ og:url / og:type。シェアデバッガーで表示確認する。',
    code: '<meta property="og:title" content="...">\n<meta property="og:image" content="https://example.com/ogp.png">',
    link: '',
  },
  {
    id: 'favicon', categoryId: 'cat-head',
    title: 'favicon / apple-touch-icon',
    description: 'favicon.ico(またはSVG)と apple-touch-icon(180x180)を設置する。デフォルトのままになっていないか。',
    code: '<link rel="icon" href="/favicon.ico">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    link: '',
  },
  {
    id: 'html-lang', categoryId: 'cat-head',
    title: 'html に lang 属性',
    description: '日本語サイトなら lang="ja"。テンプレート由来の lang="en" のまま納品しない。',
    code: '<html lang="ja">',
    link: '',
  },
  {
    id: 'canonical', categoryId: 'cat-head',
    title: 'canonical の指定',
    description: 'パラメータ付きURLや www 有無などの重複コンテンツ対策として正規URLを指定する。',
    code: '<link rel="canonical" href="https://example.com/page/">',
    link: '',
  },
  {
    id: 'noindex', categoryId: 'cat-head',
    title: '公開前に noindex を外したか',
    description: 'テスト環境用の noindex が本番に残っていないか。逆にテスト環境にはちゃんと付いているか。',
    code: '<meta name="robots" content="noindex">',
    link: '',
  },

  // ---- CSS ----
  {
    id: 'font-display', categoryId: 'cat-css',
    title: 'Webフォントに font-display: swap',
    description: 'フォント読み込み中もテキストを表示する(FOIT防止)。Google Fonts なら URL に &display=swap。',
    code: '@font-face {\n  font-family: "MyFont";\n  src: url(...);\n  font-display: swap;\n}',
    link: '',
  },
  {
    id: 'hover-media', categoryId: 'cat-css',
    title: 'hover スタイルは @media (hover: hover) 内に',
    description: 'タッチデバイスでタップ後にホバースタイルが残る問題を防ぐ。ホバー指定をメディアクエリで囲む。',
    code: '@media (hover: hover) {\n  .btn:hover { opacity: .7; }\n}',
    link: '',
  },
  {
    id: 'anim-transform', categoryId: 'cat-css',
    title: 'アニメーションは transform / opacity 中心',
    description: 'width や top を動かすとレイアウト再計算が走りカクつく。transition: all も避けて対象プロパティを明示する。',
    code: '.card { transition: transform .3s, opacity .3s; }',
    link: '',
  },
  {
    id: 'reduced-motion', categoryId: 'cat-css',
    title: 'prefers-reduced-motion への配慮',
    description: '大きく動くアニメーションは「視差効果を減らす」設定で無効化できるようにする。',
    code: '@media (prefers-reduced-motion: reduce) {\n  *, *::before, *::after { animation: none !important; transition: none !important; }\n}',
    link: '',
  },

  // ---- JS・読み込み ----
  {
    id: 'script-defer', categoryId: 'cat-js',
    title: 'script に defer(または type="module")',
    description: 'HTML解析をブロックせずにスクリプトを読み込む。body末尾置きでもよいが、方針がサイト内で統一されているか確認する。',
    code: '<script src="main.js" defer><\/script>',
    link: '',
  },
  {
    id: 'preconnect', categoryId: 'cat-js',
    title: '外部オリジンに preconnect',
    description: 'Webフォントや外部APIなど、確実に使う外部ドメインへ事前接続して読み込みを速くする。',
    code: '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    link: '',
  },
  {
    id: 'passive-listener', categoryId: 'cat-js',
    title: 'scroll / touch リスナーに passive: true',
    description: 'preventDefault しないスクロール系リスナーは passive にしてスクロール性能を改善する。',
    code: "window.addEventListener('scroll', onScroll, { passive: true });",
    link: '',
  },
  {
    id: 'console-log', categoryId: 'cat-js',
    title: 'console.log・デバッグコードの消し忘れ',
    description: 'console.log / alert / コメントアウトの残骸が本番コードに残っていないか確認する。',
    code: '',
    link: '',
  },
];
