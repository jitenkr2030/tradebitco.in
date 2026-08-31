"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Shield, Lock, Eye, Key, Server, CheckCircle, AlertTriangle } from "lucide-react"
import Link from "next/link"

const securityFeatures = [
  {
    icon: Lock,
    title: "End-to-End Encryption",
    description: "All data transmitted between your browser and our servers is encrypted using TLS 1.3. Your API keys and personal data are encrypted at rest using AES-256 encryption."
  },
  {
    icon: Key,
    title: "Two-Factor Authentication (2FA)",
    description: "Protect your account with TOTP-based two-factor authentication. We support Google Authenticator, Authy, and other standard TOTP apps. Hardware security keys (FIDO2/WebAuthn) are also supported."
  },
  {
    icon: Shield,
    title: "API Key Security",
    description: "API keys are stored with AES-256 encryption. You can set granular permissions for each key and revoke access at any time. IP whitelisting is available for enhanced control."
  },
  {
    icon: Server,
    title: "Infrastructure Security",
    description: "Our platform runs on enterprise-grade cloud infrastructure with DDoS protection, intrusion detection systems, and 24/7 monitoring. Regular penetration testing is conducted by third-party security firms."
  },
  {
    icon: Eye,
    title: "Audit Logging",
    description: "Every action on the platform is logged with full audit trails. You can review all login attempts, API calls, trade executions, and account changes in your security dashboard."
  },
]

const certifications = [
  "SOC 2 Type II",
  "ISO 27001",
  "GDPR Compliant",
  "Regular Penetration Testing",
]

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-12 max-w-5xl">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
            <Shield className="h-8 w-8 text-green-600" />
          </div>
          <h1 className="text-4xl font-bold mb-4">Security</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Your security is our top priority. We employ industry-leading measures to protect your assets and data.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {securityFeatures.map((feature) => (
            <Card key={feature.title} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  {feature.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="mb-12">
          <CardHeader className="text-center">
            <CardTitle>Certifications & Compliance</CardTitle>
            <CardDescription>Our security practices are independently verified</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap justify-center gap-4">
              {certifications.map((cert) => (
                <div key={cert} className="flex items-center gap-2 px-4 py-2 bg-green-50 rounded-full">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="font-medium text-green-800">{cert}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="text-center">
          <p className="text-muted-foreground mb-4">Have a security concern?</p>
          <Link href="/contact">
            <Badge variant="outline" className="text-sm px-4 py-2">
              <AlertTriangle className="h-4 w-4 mr-2" />
              Report a Vulnerability
            </Badge>
          </Link>
        </div>
      </div>
    </div>
  )
}
