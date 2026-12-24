export const DEFAULT_CONTENT = {
  brand: {
    name: 'NoAppMusic',
    logoUrl: 'https://noappmusic.online/image/logo.svg',
    accentColor: '#e84118',
    defaultTheme: 'light'
  },
  nav: [
    { id: 'home', label: 'Home', href: '/' },
    { id: 'folders', label: 'Folders', href: '/?view=local' },
    { id: 'pricing', label: 'Pricing', href: '/pricing' }
  ],
  hero: {
    headline: 'Play local music files offline.',
    subtext: 'Pick a folder on your phone or PC. Instant offline playback, zero uploads.',
    primaryButtonText: 'Scan & Play My Music',
    secondaryButtonText: 'Open Folder',
    heroImageUrl: 'https://noappmusic.online/image/hero.png',
    priceNote: 'Free forever locally · Cloud backup from $4.99/mo'
  },
  pricing: {
    heading: 'Simple pricing.',
    subheading: 'Local offline playback is free forever. Upgrade only if you want cloud sync.',
    plans: [
      {
        id: 'free',
        name: 'Free',
        priceMonthly: '$0',
        description: 'Play local folders offline forever with starter cloud sync.',
        storageLabel: '100 MB',
        playlistLabel: '5 synced playlists',
        popular: false,
        features: [
          'Unlimited local offline playback',
          'Up to 5 synced playlists',
          'Up to 20 songs upload',
          '5-band EQ, visualizer & synced lyrics'
        ]
      },
      {
        id: 'plus',
        name: 'Plus',
        priceMonthly: '$4.99',
        description: 'Sync unlimited playlists and back up your favorite songs across devices.',
        storageLabel: '10 GB',
        playlistLabel: 'Unlimited',
        popular: true,
        features: [
          'Everything in Free',
          'Unlimited synced playlists',
          '100 songs upload',
          'Cross-device streaming'
        ]
      },
      {
        id: 'pro',
        name: 'Pro',
        priceMonthly: '$9.99',
        description: 'Built for large lossless FLAC/WAV libraries and power listeners.',
        storageLabel: '100 GB',
        playlistLabel: 'Unlimited',
        popular: false,
        features: [
          'Everything in Plus',
          '200 songs upload',
          'Lossless FLAC & WAV backup',
          'Priority streaming & early features'
        ]
      }
    ]
  },
  footer: {
    copyright: '© 2026 NoAppMusic',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Extension', href: '/extension' }
    ]
  }
};
