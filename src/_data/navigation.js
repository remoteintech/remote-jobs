import {platforms} from './personal.js';

export default {
  top: [
    {
      text: 'Companies',
      url: '/companies/'
    },
    {
      text: 'Browse',
      url: '/browse/'
    },
    {
      text: 'About',
      url: '/about/'
    },
    {
      text: 'Blog',
      url: '/blog/'
    },
    {
      text: 'Contributing',
      url: '/contributing/'
    },
    {
      text: 'Contact',
      url: '/contact/'
    }
  ],
  // Footer columns. An item with `showVersion` shows the site version as its text.
  bottom: [
    {
      heading: 'Directory',
      items: [
        {text: 'Companies', url: '/companies/'},
        {text: 'Browse', url: '/browse/'},
        {text: 'Search', url: '/search/'},
        {text: 'Blog', url: '/blog/'}
      ]
    },
    {
      heading: 'Project',
      items: [
        {text: 'Contributing', url: '/contributing/'},
        {text: 'Changelog', url: '/changelog/', showVersion: true},
        {text: 'GitHub', url: platforms.github, rel: 'me'},
        {text: 'RSS', url: '/feed.xml', rel: 'alternate', type: 'application/atom+xml'}
      ]
    },
    {
      heading: 'About',
      items: [
        {text: 'About', url: '/about/'},
        {text: 'Contact', url: '/contact/'},
        {text: 'Privacy', url: '/privacy/'}
      ]
    }
  ]
};
