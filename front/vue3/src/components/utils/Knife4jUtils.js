function normalizeAliasPath(path) {
  if (typeof path !== 'string') {
    return path;
  }
  if (path.startsWith('/documentManager/GlobalParameters-')) {
    return '/documentManager/GlobalParameters$' + path.slice('/documentManager/GlobalParameters-'.length);
  }
  if (path.startsWith('/documentManager/OfficelineDocument-')) {
    return '/documentManager/OfficelineDocument$' + path.slice('/documentManager/OfficelineDocument-'.length);
  }
  const omdMatch = path.match(/^\/(.+)-([0-9a-fA-F]+)-omd(\/.*)?$/);
  if (omdMatch) {
    return `/${omdMatch[1]}$${omdMatch[2]}$omd${omdMatch[3] || ''}`;
  }
  return path;
}

function findMenuItemByExactPath(path, menuData) {
  var tmpComp = null;
  for (var i = 0; i < menuData.length; i++) {
    if (menuData[i].path == path) {
      tmpComp = menuData[i];
      break;
    }
    if (tmpComp == null) {
      var chds = menuData[i].children;
      if (chds != undefined && chds !== null) {
        tmpComp = findMenuItemByExactPath(path, chds);
      }
    }
  }
  return tmpComp;
}

/**
 * 根据url菜单查找组件名称,用于打开Tab选项卡
 * @param {*} path 路径
 * @param {*} menuData 菜单集合
 */
export function findComponentsByPath(path, menuData) {
  path = decodeURIComponent(path)
  if (!Array.isArray(menuData)) {
    return null;
  }
  const matched = findMenuItemByExactPath(path, menuData);
  if (matched != null) {
    return matched;
  }
  const normalized = normalizeAliasPath(path);
  if (normalized !== path) {
    return findMenuItemByExactPath(normalized, menuData);
  }
  return null;
}

/**
 * 根据菜单主键key查找菜单项
 * @param {*} key key值
 * @param {*} menuData 菜单集合
 */
export function findMenuByKey(key, menuData) {
  var tmpComp = null;
  for (var i = 0; i < menuData.length; i++) {
    if (menuData[i].key == key) {
      tmpComp = menuData[i];
      break;
    }
    if (tmpComp == null) {
      var chds = menuData[i].children;
      if (chds != undefined && chds !== null) {
        tmpComp = findMenuByKey(key, chds);
      }
    }
  }
  return tmpComp;
}
