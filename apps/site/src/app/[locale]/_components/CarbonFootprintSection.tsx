import Trans from '@/components/translation/trans/TransServer'
import ColorLine from '@/design-system/layout/ColorLine'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import LearnMoreCarbonLink from './carbonFootprintSection/LearnMoreCarbonLink'

const CarbonGraphIllustration = dynamic(
  () => import('./carbonFootprintSection/LocalizedCarbonGraphIllustration'),
  {
    loading: () => (
      <Image
        src="/_static/cms/medium_graphique_empreinte_carbone_fr_5077492f48.png"
        alt="Graphique de l'empreinte carbone"
        width={300}
        height={300}
      />
    ),
  }
)

export default function CarbonFootprintSection() {
  return (
    <div className="my-16 flex flex-col items-center px-4 md:mx-auto md:my-20 md:max-w-5xl">
      <div className="relative mb-16 pb-4 md:mb-20">
        <h2 className="mb-0 text-center text-2xl md:text-3xl">
          <Trans>Comprendre votre empreinte carbone</Trans>
        </h2>
        <ColorLine className="bg-rainbow animate-rainbow-slow absolute bottom-0 left-[15%] h-[3px] w-[70%] transition-all motion-reduce:animate-none md:left-0 md:w-full" />
      </div>

      <div className="flex flex-col items-center gap-8 md:flex-row md:items-start md:gap-16">
        <CarbonGraphIllustration />

        <div className="flex max-w-xl flex-col">
          <p className="mb-6 text-sm md:text-lg">
            <Trans>
              <strong className="text-primary-700">L’empreinte carbone</strong>{' '}
              représente la quantité de gaz à effet de serre émise par les
              activités humaines. Le calculateur d’empreinte carbone aide à{' '}
              <strong className="text-primary-700">repérer les usages</strong>{' '}
              qui contribuent le plus au changement climatique et à{' '}
              <strong className="text-primary-700">choisir les actions</strong>{' '}
              les plus efficaces pour réduire son impact.
            </Trans>
          </p>

          <LearnMoreCarbonLink />
        </div>
      </div>
    </div>
  )
}
