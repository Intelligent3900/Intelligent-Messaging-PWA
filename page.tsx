
import { SettingsInterface } from '@/components/settings-interface'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Settings - Base44',
  description: 'Configure your Base44 messaging settings',
}

export default function SettingsPage() {
  return <SettingsInterface />
}
