import type { ReactNode } from 'react'
import Tex from '../components/Tex'
import { VALID_TO } from '../engine/magnetic.ts'

function Topic({ title, intuition, children }: { title: string; intuition: ReactNode; children: ReactNode }) {
  return (
    <section className="card mb-3">
      <div className="card-body">
        <h2 className="card-title">{title}</h2>
        {intuition}
        <details><summary>Derivazione</summary><div className="mt-3">{children}</div></details>
      </div>
    </section>
  )
}

export default function MethodPage() {
  return (
    <div className="column reading">
      <h1>Metodo</h1>
      <p className="text-secondary">Come l'app passa dai sensori del telefono al nome di un vento. Per ogni punto c'è prima l'idea, poi il calcolo.</p>

      <Topic title="Il vento si indica da dove viene" intuition={<p>Una Tramontana soffia da nord verso sud. Una bandiera, invece, si stende verso dove il vento va. Confondere i due versi è l'errore più comune: sposta il risultato di 180°.</p>}>
        <p>Si misura l'azimut di provenienza <Tex>{'\\theta'}</Tex> da nord in senso orario. Con <Tex>{'u'}</Tex> positiva verso est, <Tex>{'v'}</Tex> positiva verso nord e velocità <Tex>{'V'}</Tex>, le componenti del moto dell'aria sono</p>
        <Tex block>{'u = -V\\sin\\theta, \\qquad v = -V\\cos\\theta'}</Tex>
        <p>Il segno meno traduce «viene da» in «va verso». Per tornare indietro serve l'arcotangente a due argomenti, che distingue i quadranti:</p>
        <Tex block>{'\\theta = \\operatorname{atan2}(-u,\\,-v) \\bmod 360^\\circ'}</Tex>
        <p>Controllo: un vento di Ponente ha <Tex>{'\\theta = 270^\\circ'}</Tex>, quindi <Tex>{'u = V'}</Tex> e <Tex>{'v = 0'}</Tex>. L'aria va verso est.</p>
      </Topic>

      <Topic title="Dal grado al nome" intuition={<p>Sedici venti dividono il cerchio in settori di 22,5°. Ogni nome vale per metà settore prima e metà dopo la sua direzione: la Tramontana va da 348,75° a 11,25°.</p>}>
        <p>Con i settori numerati da 0 (nord) a 15, l'indice è</p>
        <Tex block>{'k = \\left\\lfloor \\frac{\\theta + 11{,}25^\\circ}{22{,}5^\\circ} \\right\\rfloor \\bmod 16'}</Tex>
        <p>Il modulo chiude il cerchio: 349° dà <Tex>{'\\lfloor 360{,}25/22{,}5 \\rfloor = 16'}</Tex>, che torna a 0, cioè nord. Lo stesso calcolo servirà per la rosa statistica.</p>
      </Topic>

      <Topic title="Nord magnetico e nord geografico" intuition={<p>L'ago della bussola segue il campo magnetico terrestre, che non punta esattamente al polo. L'angolo fra i due nord si chiama declinazione. Cambia da luogo a luogo e di anno in anno.</p>}>
        <p>Se la declinazione <Tex>{'D'}</Tex> è positiva verso est, la direzione geografica è <Tex>{'\\theta_{g} = \\theta_{m} + D'}</Tex>. Il valore viene dal World Magnetic Model 2025, che descrive il campo come gradiente di un potenziale in armoniche sferiche:</p>
        <Tex block>{'W = a\\sum_{n=1}^{12}\\left(\\frac{a}{r}\\right)^{n+1}\\sum_{m=0}^{n}\\left(g_n^m\\cos m\\lambda + h_n^m\\sin m\\lambda\\right)\\breve P_n^m(\\sin\\varphi\')'}</Tex>
        <p>Dalle componenti orizzontali nord <Tex>{'X'}</Tex> ed est <Tex>{'Y'}</Tex> si ricava <Tex>{'D = \\operatorname{atan2}(Y, X)'}</Tex>. I coefficienti <Tex>{'g_n^m'}</Tex> e <Tex>{'h_n^m'}</Tex> cambiano nel tempo in modo lineare. Il calcolo dell'app coincide con i 100 valori di prova pubblicati dalla NOAA. Il modello vale fino al {VALID_TO}, poi va sostituito.</p>
        <p>Il modello non conosce ferro, cavi e magneti vicini, che spostano la bussola molto più della declinazione. Fonte: <a href="https://www.ncei.noaa.gov/products/world-magnetic-model" target="_blank" rel="noreferrer">NOAA, World Magnetic Model</a>.</p>
      </Topic>

      <Topic title="Dal telefono alla direzione" intuition={<p>In piano conta il bordo alto dello schermo, come in una bussola. Alzando il telefono conta dove guarda il retro. Su iPhone il giroscopio segue i movimenti e la bussola corregge il nord poco per volta, solo quando il telefono è quasi in piano.</p>}>
        <p>Il browser fornisce tre angoli, <Tex>{'\\alpha, \\beta, \\gamma'}</Tex>, cioè tre rotazioni successive attorno agli assi del telefono. La rotazione completa è</p>
        <Tex block>{'R = R_z(\\alpha)\\,R_x(\\beta)\\,R_y(\\gamma)'}</Tex>
        <p>Le colonne di <Tex>{'R'}</Tex> sono gli assi del telefono visti da terra, con <Tex>{'x'}</Tex> verso est, <Tex>{'y'}</Tex> verso nord e <Tex>{'z'}</Tex> in alto. Per il vettore scelto <Tex>{'\\mathbf{p}'}</Tex> l'azimut è</p>
        <Tex block>{'\\theta = \\operatorname{atan2}(p_x,\\,p_y)'}</Tex>
        <p>In piano <Tex>{'\\mathbf{p}'}</Tex> è il bordo alto dello schermo; alzato è l'asse che esce dal retro. Il passaggio avviene fra 41° e 57° di inclinazione. In mezzo la vista resta quella di prima, così non sfarfalla.</p>
      </Topic>
    </div>
  )
}
