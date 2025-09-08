import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { PrivyProvider } from '@privy-io/react-auth'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'ConnectFlow - Smartly organize and engage your network',
  description: 'A Farcaster Frame-based app that helps users intelligently prioritize, group, and message their contacts for more efficient communication.',
  keywords: ['farcaster', 'contacts', 'networking', 'prioritization', 'messaging'],
  authors: [{ name: 'ConnectFlow Team' }],
  openGraph: {
    title: 'ConnectFlow',
    description: 'Smartly organize and engage your network',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ConnectFlow - Smart Contact Management',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ConnectFlow',
    description: 'Smartly organize and engage your network',
    images: ['/og-image.png'],
  },
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <PrivyProvider
          appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID!}
          config={{
            appearance: {
              theme: 'dark',
              accentColor: '#10b981',
              logo: '/logo.png',
            },
            embeddedWallets: {
              createOnLogin: 'users-without-wallets',
            },
            loginMethods: ['wallet', 'farcaster'],
            supportedChains: [
              {
                id: 8453, // Base
                name: 'Base',
                network: 'base',
                nativeCurrency: {
                  decimals: 18,
                  name: 'Ethereum',
                  symbol: 'ETH',
                },
                rpcUrls: {
                  default: {
                    http: ['https://mainnet.base.org'],
                  },
                  public: {
                    http: ['https://mainnet.base.org'],
                  },
                },
                blockExplorers: {
                  default: { name: 'BaseScan', url: 'https://basescan.org' },
                },
              },
            ],
          }}
        >
          <div className="min-h-screen bg-cf-bg">
            {children}
          </div>
        </PrivyProvider>
      </body>
    </html>
  )
}
