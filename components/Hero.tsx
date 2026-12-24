import Photo from './Photo';

interface Props { image: string; title: string; subtitle: string; buttonText: string }

export default function Hero({ image, title, subtitle, buttonText }: Props) {
  return (
    <section className="hero-track on-dark relative h-[135svh] text-white motion-reduce:h-[100svh]">
      <div className="sticky top-0 h-[100svh] min-h-[34rem] overflow-hidden">
        <div className="hero-frame absolute inset-0 overflow-hidden bg-adria-900">
          <Photo src={image} alt="" fill priority sizes="(orientation: portrait) 80vh, 100vw" className="hero-photo object-cover object-[55%_50%] saturate-[1.18]" />
          {/* Deepens the sky behind the headline and the menu */}
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(2,28,66,.66)_0,rgba(2,40,88,.44)_36%,rgba(2,40,88,.08)_60%,rgba(3,22,44,.12)_100%)]" />
        </div>
        <div className="hero-lift relative">
          <div className="hero-text wrap flex flex-col items-center pt-[clamp(6.5rem,17svh,11rem)] text-center">
            <h1>
              <span className="display block text-[clamp(3.1rem,14.5vw,8.75rem)] leading-[.98] tracking-[-.05em]">{title}</span>
              <span className="mx-auto mt-5 block max-w-[34rem] text-[1.3rem] font-medium leading-snug tracking-[-.01em] sm:text-2xl lg:mt-6 lg:max-w-none lg:text-[1.75rem]">{subtitle}</span>
            </h1>
            <a href="#apartments" className="btn-light mt-8 lg:mt-9">{buttonText}</a>
          </div>
        </div>
      </div>
    </section>
  );
}
