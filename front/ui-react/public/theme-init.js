(function () {
  var colorScheme = null;
  var themeColor = null;
  try {
    colorScheme = localStorage.getItem('knife4j-next:color-scheme');
    themeColor = localStorage.getItem('knife4j-next:theme-color');
  } catch (e) {
    // Storage may be blocked; fall back to system color scheme.
  }

  var root = document.documentElement;
  var meta = document.querySelector('meta[name="color-scheme"]');
  if (colorScheme === 'dark' || colorScheme === 'light') {
    if (meta) meta.content = colorScheme;
    root.dataset.colorScheme = colorScheme;
  } else {
    if (meta) meta.content = 'light dark';
    delete root.dataset.colorScheme;
  }

  if (
    themeColor === 'teal' ||
    themeColor === 'green' ||
    themeColor === 'purple' ||
    themeColor === 'orange'
  ) {
    root.dataset.themeColor = themeColor;
  } else {
    delete root.dataset.themeColor;
  }
})();
