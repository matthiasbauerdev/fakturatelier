export function ImpressumPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 md:p-8">
      <h1 className="text-3xl font-bold">Impressum</h1>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Angaben gemäß § 5 TMG</h2>
        <p>[Name]</p>
        <p>[Straße und Hausnummer]</p>
        <p>[PLZ Ort]</p>
        <p>[Land]</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Kontakt</h2>
        <p>E-Mail: [E-Mail-Adresse]</p>
        <p>Telefon: [Telefonnummer]</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Verantwortlich für den Inhalt nach § 55 Abs. 2 RStV</h2>
        <p>[Name]</p>
        <p>[Anschrift]</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Verbraucherstreitbeilegung</h2>
        <p>
          Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer
          Verbraucherschlichtungsstelle teilzunehmen.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Urheberrecht</h2>
        <p>
          Die durch die Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen
          dem deutschen Urheberrecht. Die Vervielfältigung, Bearbeitung, Verbreitung und jede Art
          der Verwertung außerhalb der Grenzen des Urheberrechtes bedürfen der schriftlichen
          Zustimmung des jeweiligen Autors bzw. Erstellers.
        </p>
      </section>
    </div>
  )
}
