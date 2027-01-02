/**
 * Fathom events for company links, contribute links, filters and search.
 * Events never include search text or the filter value chosen.
 */
(function() {
  'use strict';

  // Only run if Fathom is available
  if (typeof fathom === 'undefined') {
    return;
  }

  document.addEventListener('click', function(event) {
    var link = event.target.closest('[data-track-outbound], [data-track-contribute]');

    if (!link) {
      return;
    }

    var companyName = link.getAttribute('data-track-outbound');
    var linkType = link.getAttribute('data-track-link');
    var contribution = link.getAttribute('data-track-contribute');

    if (companyName) {
      fathom.trackEvent('Visit: ' + companyName);
    }
    if (linkType) {
      fathom.trackEvent('Click: ' + linkType);
    }
    if (contribution) {
      fathom.trackEvent('Contribute: ' + contribution);
    }
  });

  document.addEventListener('change', function(event) {
    var filter = event.target.getAttribute('data-track-filter');

    if (filter) {
      fathom.trackEvent('Filter: ' + filter);
    }
  });

  // Each search event is sent once per page view, across both search boxes
  var searchSent = false;
  var noResultsSent = false;
  var searchTimer;

  // Waits for Pagefind to finish before checking for no results
  function checkResults(input, attempts) {
    var status = input.closest('.pagefind-ui').querySelector('.pagefind-ui__message');
    var message = status ? status.textContent.trim() : '';

    if (!message || message.indexOf('Searching') === 0) {
      if (attempts > 0) {
        searchTimer = setTimeout(function() {
          checkResults(input, attempts - 1);
        }, 250);
      }
    } else if (message.indexOf('No results') === 0 && !noResultsSent) {
      noResultsSent = true;
      fathom.trackEvent('Search: no results');
    }
  }

  document.addEventListener('input', function(event) {
    var input = event.target;

    // Untrusted events are the page filling the box, such as from "View all results"
    if (!event.isTrusted || !input.matches('.pagefind-ui__search-input')) {
      return;
    }

    clearTimeout(searchTimer);
    searchTimer = setTimeout(function() {
      if (!input.value.trim()) {
        return;
      }
      if (!searchSent) {
        searchSent = true;
        fathom.trackEvent('Search: used');
      }
      checkResults(input, 40);
    }, 1000);
  });
})();
