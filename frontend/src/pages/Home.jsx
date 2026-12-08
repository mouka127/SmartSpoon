import { Link } from "react-router-dom";
import { Show } from "@clerk/react";

export function Home() {
  return (
    <main className="home">
      <section className="hero">
        <p className="eyebrow">Köket, med Grok</p>
        <h1>
          Säg vad du är sugen på.
          <em> Vi tar receptet och inköpen.</em>
        </h1>
        <p className="lede">
          Beskriv middagen, vad som finns hemma och hur många ni är. SmartSpoon
          diskuterar rätten med dig och lägger ingredienserna på din inköpslista.
        </p>
        <div className="hero-actions">
          <Show when="signed-out">
            <Link className="button solid" to="/sign-up">
              Börja laga
            </Link>
            <Link className="button ghost" to="/sign-in">
              Jag har redan konto
            </Link>
          </Show>
          <Show when="signed-in">
            <Link className="button solid" to="/kok">
              Öppna köket
            </Link>
            <Link className="button ghost" to="/inkop">
              Inköpslistan
            </Link>
          </Show>
        </div>
      </section>

      <section className="sample" aria-label="Exempel">
        <article className="sample-chat">
          <p className="sample-user">Något varmt till fyra, gärna med citron och inte för krångligt.</p>
          <div className="sample-assistant">
            <p>Citronkyckling i ugn. En plåt, ungefär 40 minuter.</p>
            <ol>
              <li>Blanda citron, vitlök och olja.</li>
              <li>Vänd klubborna och lägg potatis runt om.</li>
              <li>Ugn på 200 grader tills skinnen är gyllene.</li>
            </ol>
          </div>
        </article>
        <aside className="sample-list">
          <p className="eyebrow">På listan</p>
          <ul>
            <li>
              <span>Kycklingklubbor</span>
              <em>8 st</em>
            </li>
            <li>
              <span>Citron</span>
              <em>2 st</em>
            </li>
            <li>
              <span>Vitlök</span>
              <em>1 knöl</em>
            </li>
            <li>
              <span>Potatis</span>
              <em>800 g</em>
            </li>
          </ul>
        </aside>
      </section>

      <section className="steps">
        <article>
          <span>01</span>
          <h2>Beskriv</h2>
          <p>Säg vad du vill äta, hur lång tid du har och vad som redan står i kylen.</p>
        </article>
        <article>
          <span>02</span>
          <h2>Justera</h2>
          <p>Be om färre steg, andra portioner eller att en ingrediens byts ut.</p>
        </article>
        <article>
          <span>03</span>
          <h2>Handla</h2>
          <p>När rätten är bestämd läggs ingredienserna på listan. Du kan också skriva in varor själv.</p>
        </article>
      </section>
    </main>
  );
}
