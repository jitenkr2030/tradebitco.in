"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Scale, Globe, FileCheck, Shield, CheckCircle } from "lucide-react"
import Link from "next/link"

const regulations = [
  {
    region: "United States",
    icon: Globe,
    items: ["FinCEN Registration", "Bank Secrecy Act (BSA) Compliance", "State Money Transmitter Licenses"]
  },
  {
    region: "European Union",
    icon: Globe,
    items: ["MiCA Regulation Compliance", "GDPR Data Protection", "Anti-Money Laundering (AML) Directives"]
  },
  {
    region: "Global Standards",
    icon: Scale,
    items: ["FATF Travel Rule Compliance", "KYC/AML Procedures", "SOC 2 Type II Certification"]
  },
]

export default function CompliancePage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-12 max-w-5xl">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
            <Scale className="h-8 w-8 text-blue-600" />
          </div>
          <h1 className="text-4xl font-bold mb-4">Compliance</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            TradeBitcoin operates in full compliance with global financial regulations. We are committed to maintaining the highest standards of regulatory compliance.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {regulations.map((reg) => (
            <Card key={reg.region}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <reg.icon className="h-5 w-5 text-primary" />
                  {reg.region}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {reg.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                      <span className="text-sm text-muted-foreground">{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="mb-8">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2">
              <Shield className="h-5 w-5" />
              Our Commitment
            </CardTitle>
          </CardHeader>
          <CardContent className="prose prose-gray max-w-none">
            <div className="space-y-4 text-muted-foreground">
              <p>
                TradeBitcoin is committed to operating with complete transparency and in full compliance with all applicable laws and regulations. We work closely with regulatory bodies worldwide to ensure our platform meets or exceeds all requirements for digital asset trading platforms.
              </p>
              <p>
                Our compliance team continuously monitors regulatory developments and updates our policies and procedures accordingly. We conduct regular internal and external audits to verify our compliance posture.
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap justify-center gap-4">
          <Link href="/privacy"><Button variant="outline">Privacy Policy</Button></Link>
          <Link href="/terms"><Button variant="outline">Terms of Service</Button></Link>
          <Link href="/contact"><Button>Contact Us</Button></Link>
        </div>
      </div>
    </div>
  )
}