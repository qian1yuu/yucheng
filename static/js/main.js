/* 榆城家具静态网站 - 公共脚本
 * 深色沉浸奢侈风。数据来自 CVM Flask 只读 API（/api/products），图片走腾讯云 COS。
 * 备案后只需改 API_BASE 一处。
 */

var API_BASE = 'http://106.52.83.116';

/* 通用 fetch：后端返回 { code:200, data:... }
 * HTTPS 网页不能直接请求 HTTP 接口（混合内容拦截），
 * 这里用公共 CORS 代理把 HTTP 接口转成 HTTPS。
 * 等 CVM 配好 HTTPS 后，把 USE_PROXY 改成 false 即可直连。 */
var USE_PROXY = true;

function apiGet(path) {
  var target = API_BASE + path;
  var url = USE_PROXY
    ? 'https://api.allorigins.win/raw?url=' + encodeURIComponent(target)
    : target;
  return fetch(url)
    .then(function (res) { return res.json(); })
    .then(function (json) {
      if (json && json.code === 200) return json.data;
      throw new Error((json && json.msg) || '接口返回异常');
    });
}

/* 价格格式化：千分位 */
function formatPrice(price) {
  if (price === null || price === undefined || price === '' || isNaN(price)) return '';
  var n = Number(price);
  var s = (Math.round(n * 100) / 100).toFixed(2).replace(/\.?0+$/, '');
  var parts = s.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

/* 取主图 */
function mainImage(images) {
  if (!images) return '';
  if (typeof images === 'string') return images;
  if (Array.isArray(images) && images.length) return images[0];
  return '';
}

/* HTML 转义 */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ====================== 首页：渲染产品卡片到 #product-list ====================== */
function renderProducts(products) {
  var box = document.getElementById('product-list');
  if (!box) return;

  if (!products || !products.length) {
    box.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:rgba(234,229,221,.4);padding:60px 0;">暂无产品，请稍后再试。</p>';
    return;
  }

  box.innerHTML = products.map(function (p) {
    var img = mainImage(p.images);
    var price = formatPrice(p.price);
    var wood = p.wood_type || '';
    var name = escapeHtml(p.name);
    var bgStyle = img ? "background-image:url('" + escapeHtml(img) + "')" : '';
    return '<div class="product-card">' +
      '  <div class="product-image-wrapper">' +
      '    <div class="product-image" role="img" aria-label="' + name + '" style="' + bgStyle + '" onclick="openLightbox(\'' + escapeHtml(img) + '\', \'' + name + '\')"></div>' +
      '  </div>' +
      '  <div class="product-info">' +
      '    <h3 class="product-name">' + name + '</h3>' +
      '    <div class="product-meta">' +
      '      <span>' + escapeHtml(wood) + '</span>' +
      (price ? '      <span class="product-price">¥' + price + '</span>' : '      <span class="product-price muted">价格面议</span>') +
      '    </div>' +
      '    <div class="product-card-foot">' +
      '      <a class="btn-view" href="product.html?id=' + p.id + '">查看详情</a>' +
      '    </div>' +
      '  </div>' +
      '</div>';
  }).join('');
}

/* ====================== 详情页：?id= 动态加载 ====================== */
function renderDetail() {
  var root = document.getElementById('detail-root');
  if (!root) return;
  var id = new URLSearchParams(location.search).get('id');
  if (!id) {
    root.innerHTML = '<p style="padding:60px 0;color:rgba(234,229,221,.4);text-align:center;">缺少产品参数。<br><a href="index.html" style="color:#EAE5DD;">返回首页</a></p>';
    return;
  }

  apiGet('/api/products/' + encodeURIComponent(id))
    .then(function (p) {
      var img = mainImage(p.images);
      var price = formatPrice(p.price);
      var wood = p.wood_type || '—';
      var category = p.category || '';
      var name = escapeHtml(p.name);
      var desc = p.description ? escapeHtml(p.description).replace(/\n/g, '<br>') : '暂无介绍。';
      var bgStyle = img ? "background-image:url('" + escapeHtml(img) + "')" : '';

      document.title = p.name + ' - 榆城家具';

      root.innerHTML =
        '<div class="breadcrumb">' +
        '  <a href="index.html">首页</a>' +
        '  <span class="breadcrumb-sep">/</span>' +
        '  <a href="index.html#products">产品展示</a>' +
        '  <span class="breadcrumb-sep">/</span>' +
        '  <span>' + name + '</span>' +
        '</div>' +
        '<div class="product-detail-content">' +
        '  <div class="product-detail-photo" role="img" aria-label="' + name + '" style="' + bgStyle + '" onclick="openLightbox(\'' + escapeHtml(img) + '\', \'' + name + '\')"></div>' +
        '  <div class="product-detail-info">' +
        '    <div class="product-tags">' +
        '      <span class="product-detail-category">' + escapeHtml(category) + '</span>' +
        '      <span class="product-detail-wood">' + escapeHtml(wood) + '</span>' +
        '    </div>' +
        '    <h1 class="product-detail-name">' + name + '</h1>' +
        '    <p class="product-detail-description">' + desc + '</p>' +
        '    <div class="product-detail-price">' +
        '      <span class="price-label">参考价格</span>' +
        (price ? '      <span class="price-value">¥' + price + '</span>' : '      <span class="price-value" style="font-size:20px;">价格面议 · 微信咨询</span>') +
        '    </div>' +
        '    <div class="spec-item"><span class="spec-label">木材材质</span><span class="spec-value">' + escapeHtml(wood) + '</span></div>' +
        '    <div class="spec-item"><span class="spec-label">工艺类型</span><span class="spec-value">传统木雕工艺</span></div>' +
        '    <div class="spec-item"><span class="spec-label">尺寸规格</span><span class="spec-value">可定制尺寸</span></div>' +
        '    <div class="product-detail-actions">' +
        '      <a href="index.html#contact" class="btn">联系咨询</a>' +
        '      <a href="index.html#products" class="btn btn-ghost">返回列表</a>' +
        '    </div>' +
        '  </div>' +
        '</div>';
    })
    .catch(function (err) {
      console.error('详情加载失败', err);
      root.innerHTML = '<p style="padding:60px 0;color:rgba(234,229,221,.4);text-align:center;">产品不存在或已下架。<br><a href="index.html" style="color:#EAE5DD;">返回首页</a></p>';
    });
}

/* ====================== 邮箱 ====================== */
function openEmail() {
  var toEmail = 'yucheng_furniture@qq.com';
  var done = function () {
    alert('邮箱地址已复制：\n\n' + toEmail + '\n\n即将为你打开 QQ 邮箱，粘贴到「收件人」即可发送。');
    window.open('https://mail.qq.com/', '_blank');
  };
  var fail = function () {
    alert('请手动复制邮箱地址：\n\n' + toEmail);
    window.open('https://mail.qq.com/', '_blank');
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(toEmail).then(done).catch(fail);
  } else {
    var ta = document.createElement('textarea');
    ta.value = toEmail;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { fail(); }
    document.body.removeChild(ta);
  }
}

/* ====================== 灯箱 ====================== */
var lightboxScale = 1, lightboxTranslateX = 0, lightboxTranslateY = 0, isDragging = false;
var dragStartX = 0, dragStartY = 0, dragTranslateStartX = 0, dragTranslateStartY = 0, mouseMoved = false;

function updateLightboxTransform() {
  var el = document.getElementById('lightbox-img');
  if (el) {
    el.style.transform = 'translate(' + lightboxTranslateX + 'px,' + lightboxTranslateY + 'px) scale(' + lightboxScale + ')';
  }
}
function openLightbox(imageSrc, caption) {
  if (!imageSrc) return;
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightbox-img');
  var lightboxCaption = document.getElementById('lightbox-caption');
  lightboxScale = 1; lightboxTranslateX = 0; lightboxTranslateY = 0;
  lightboxImg.style.backgroundImage = "url('" + imageSrc + "')";
  lightboxImg.style.transform = 'scale(1)';
  lightboxImg.style.cursor = 'zoom-in';
  if (lightboxCaption) lightboxCaption.textContent = caption || '';
  lightbox.classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeLightbox() {
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightbox-img');
  lightboxScale = 1; lightboxTranslateX = 0; lightboxTranslateY = 0;
  if (lightboxImg) lightboxImg.style.transform = 'scale(1)';
  lightbox.classList.remove('active');
  document.body.style.overflow = '';
}

/* ====================== 初始化 ====================== */
document.addEventListener('DOMContentLoaded', function () {
  // 顶部滚动阴影
  var header = document.querySelector('.header');
  window.addEventListener('scroll', function () {
    if (header) header.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });

  // 灯箱交互绑定一次
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightbox-img');
  if (lightbox && lightboxImg) {
    lightboxImg.addEventListener('wheel', function (e) {
      e.preventDefault();
      lightboxScale = Math.max(0.5, Math.min(5, lightboxScale + (e.deltaY > 0 ? -0.15 : 0.15)));
      if (lightboxScale <= 1) { lightboxTranslateX = 0; lightboxTranslateY = 0; }
      lightboxImg.style.cursor = lightboxScale > 1 ? 'grab' : 'zoom-in';
      updateLightboxTransform();
    }, { passive: false });

    lightboxImg.addEventListener('mousedown', function (e) {
      if (lightboxScale <= 1) return;
      e.preventDefault();
      mouseMoved = false; isDragging = true;
      dragStartX = e.clientX; dragStartY = e.clientY;
      dragTranslateStartX = lightboxTranslateX; dragTranslateStartY = lightboxTranslateY;
      this.style.cursor = 'grabbing';
      this.style.transition = 'none';
    });
    document.addEventListener('mousemove', function (e) {
      if (!isDragging) return;
      mouseMoved = true;
      lightboxTranslateX = dragTranslateStartX + (e.clientX - dragStartX);
      lightboxTranslateY = dragTranslateStartY + (e.clientY - dragStartY);
      if (lightboxImg) lightboxImg.style.transform = 'translate(' + lightboxTranslateX + 'px,' + lightboxTranslateY + 'px) scale(' + lightboxScale + ')';
    });
    document.addEventListener('mouseup', function () {
      if (isDragging) { isDragging = false; if (lightboxImg) lightboxImg.style.cursor = lightboxScale > 1 ? 'grab' : 'zoom-in'; }
    });
    lightboxImg.addEventListener('dblclick', function (e) {
      e.preventDefault();
      lightboxScale = 1; lightboxTranslateX = 0; lightboxTranslateY = 0;
      this.style.transform = 'scale(1)';
    });
    lightbox.addEventListener('mousedown', function () { mouseMoved = false; });
    lightbox.addEventListener('click', function (e) {
      if ((e.target === this || e.target.classList.contains('lightbox-caption')) && !mouseMoved) closeLightbox();
    });
    var closeEl = document.querySelector('.lightbox-close');
    if (closeEl) closeEl.addEventListener('click', function (e) { e.stopPropagation(); closeLightbox(); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (lightbox && lightbox.classList.contains('active')) closeLightbox();
      var pop = document.getElementById('map-popover');
      if (pop && pop.classList.contains('show')) pop.classList.remove('show');
    }
  });

  // ===== 地图弹窗（点地址卡片展开，点地图项跳真实 App） =====
  // 门店真实坐标：lat=25.821817, lng=100.142599
  function getMapUrl(type) {
    if (type === 'amap')  return 'https://uri.amap.com/marker?position=100.142599,25.821817&name=%E6%A6%86%E5%9F%8E%E5%AE%B6%E5%85%B7&address=%E4%BA%91%E5%8D%97%E7%9C%81%E5%A4%A7%E7%90%86%E7%99%BD%E6%97%8F%E8%87%AA%E6%B2%BB%E5%B7%9E%E5%A4%A7%E7%90%86%E5%B8%82%E6%B9%BE%E6%A1%A5%E9%95%87%E5%90%91%E9%98%B3%E6%BA%AA%E6%9D%911%E7%A4%BE4%E5%8F%B7';
    if (type === 'tencent') return 'https://apis.map.qq.com/uri/v1/marker?coord=100.142599,25.821817&title=%E6%A6%86%E5%9F%8E%E5%AE%B6%E5%85%B7&addr=%E4%BA%91%E5%8D%97%E7%9C%81%E5%A4%A7%E7%90%86%E7%99%BD%E6%97%8F%E8%87%AA%E6%B2%BB%E5%B7%9E%E5%A4%A7%E7%90%86%E5%B8%82%E6%B9%BE%E6%A1%A5%E9%95%87%E5%90%91%E9%98%B3%E6%BA%AA%E6%9D%911%E7%A4%BE4%E5%8F%B7';
    if (type === 'baidu') return 'https://map.baidu.com/?newmap=1&s=con%26wd%3D%E6%A6%86%E5%9F%8E%E5%AE%B6%E5%85%B7%26c%3D111&l=16';
    return '#';
  }
  var addressCard = document.getElementById('address-card');
  var mapPopover = document.getElementById('map-popover');
  if (addressCard && mapPopover) {
    // 给三个地图链接赋真实跳转 URL
    var mapItems = mapPopover.querySelectorAll('[data-map]');
    for (var i = 0; i < mapItems.length; i++) {
      mapItems[i].setAttribute('href', getMapUrl(mapItems[i].getAttribute('data-map')));
    }
    // 点地址卡片：展开/收起弹窗
    addressCard.addEventListener('click', function (e) {
      e.stopPropagation();
      mapPopover.classList.toggle('show');
    });
    // 点弹窗本身不关闭
    mapPopover.addEventListener('click', function (e) { e.stopPropagation(); });
    // 点页面其他任意处关闭弹窗
    document.addEventListener('click', function () {
      mapPopover.classList.remove('show');
    });
  }

  // 首页产品列表
  if (document.getElementById('product-list')) {
    apiGet('/api/products')
      .then(renderProducts)
      .catch(function (err) {
        console.error('产品加载失败', err);
        var box = document.getElementById('product-list');
        if (box) box.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:rgba(234,229,221,.4);padding:60px 0;">产品加载失败，请检查网络后刷新。</p>';
      });
  }
  if (document.getElementById('detail-root')) renderDetail();
});

/* ====================== 图片保护 ====================== */
(function () {
  function isProtected(el) {
    while (el && el !== document.body) {
      if (el.tagName === 'IMG') return true;
      if (el.className && String(el.className).indexOf('product-image') !== -1) return true;
      el = el.parentNode;
    }
    return false;
  }
  document.addEventListener('contextmenu', function (e) { if (isProtected(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { if (isProtected(e.target)) e.preventDefault(); });
})();
