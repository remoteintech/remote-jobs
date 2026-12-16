/**
 * Works out where an old or mistyped company address should go.
 * Used by the 404 page (src/common/404.njk), which inlines this file through
 * a Nunjucks include, so avoid double curly braces in it.
 *
 * Handles `/slug`, `/slug/`, `/companies/slug` and `/companies/slug/`,
 * matching the slug case-insensitively.
 *
 * @param {string} pathname  location.pathname of the missing page
 * @param {Object} data  { current: [slugs], renamed: { old: new }, removed: [slugs] }
 * @returns {Object|null}  { action: 'redirect', to } or { action: 'removed', slug }
 */
function resolveLegacyPath(pathname, data) {
  var path;
  try {
    path = decodeURIComponent(pathname);
  } catch (e) {
    path = pathname;
  }
  var match = /^\/(?:companies\/)?([^\/]+)\/?$/.exec(path);
  if (!match) return null;

  var slug = match[1].toLowerCase();
  var lower = function (list) {
    return list.map(function (s) { return String(s).toLowerCase(); });
  };

  var i = lower(data.current).indexOf(slug);
  if (i !== -1) {
    return { action: 'redirect', to: '/companies/' + data.current[i] + '/' };
  }

  for (var old in data.renamed) {
    if (Object.prototype.hasOwnProperty.call(data.renamed, old) && old.toLowerCase() === slug) {
      return { action: 'redirect', to: '/companies/' + data.renamed[old] + '/' };
    }
  }

  if (lower(data.removed).indexOf(slug) !== -1) {
    return { action: 'removed', slug: slug };
  }

  return null;
}

if (typeof module !== 'undefined') module.exports = resolveLegacyPath;
