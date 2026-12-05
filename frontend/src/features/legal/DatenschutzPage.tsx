export function DatenschutzPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 md:p-8">
      <h1 className="text-3xl font-bold">Datenschutzerklärung</h1>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">1. Verantwortlicher</h2>
        <p>[Name]</p>
        <p>[Anschrift]</p>
        <p>E-Mail: [E-Mail-Adresse]</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">2. Erhobene Daten</h2>
        <p>Wir verarbeiten folgende Daten:</p>
        <ul className="list-disc pl-6">
          <li>Kontodaten (Name, E-Mail-Adresse, Passwort-Hash)</li>
          <li>Workspace- und Firmendaten</li>
          <li>Kunden-, Angebots- und Rechnungsdaten</li>
          <li>Technische Daten wie IP-Adresse und Browserinformationen</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">3. Zwecke und Rechtsgrundlagen</h2>
        <p>
          Die Verarbeitung erfolgt zur Bereitstellung und Verwaltung des Dienstes,
          zur Vertragserfüllung und zur Erfüllung gesetzlicher Pflichten. Rechtsgrundlagen sind
          Art. 6 Abs. 1 lit. b und lit. c DSGVO.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">4. Speicherdauer</h2>
        <p>
          Daten werden nur so lange gespeichert, wie sie für die genannten Zwecke erforderlich sind
          oder gesetzliche Aufbewahrungspflichten bestehen.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">5. Weitergabe</h2>
        <p>
          Eine Weitergabe an Dritte erfolgt nur, soweit gesetzlich zulässig oder zur Erbringung des
          Dienstes erforderlich.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">6. Ihre Rechte</h2>
        <p>
          Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung,
          Datenübertragbarkeit und Widerspruch. Wenden Sie sich dazu an die oben genannte
          Kontaktadresse.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">7. Cookies und lokale Speicherung</h2>
        <p>
          Die Anwendung verwendet lokale Speicherung im Browser, um Anmeldedaten, Workspace-
          Informationen und Einstellungen zu speichern. Es werden keine Tracking-Cookies ohne Ihre
          Einwilligung gesetzt.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">8. Beschwerderecht</h2>
        <p>
          Sie haben das Recht, sich bei einer Datenschutz-Aufsichtsbehörde zu beschweren.
        </p>
      </section>
    </div>
  )
}
