import React from 'react';
import { ArrowLeft, Mail, Phone } from 'lucide-react';
import { ViewType } from '../../types';

interface LegalViewProps {
  mode: 'legal-about' | 'legal-contact' | 'legal-privacy' | 'legal-terms';
  onBack: () => void;
  onNavigate: (view: ViewType) => void;
}

export const LegalView: React.FC<LegalViewProps> = ({ mode, onBack, onNavigate }) => {
  const contentMap = {
    'legal-about': {
      eyebrow: 'Institucional',
      title: 'Sobre a NIL-SON MUSIC',
      paragraphs: [
        'A NIL-SON MUSIC ("A tua música, o teu espaço") é uma plataforma digital dedicada à divulgação musical, promoção de artistas independentes, descoberta de novos talentos, jornalismo cultural e distribuição de faixas em Angola e nos países de língua portuguesa.',
        'Todas as obras distribuídas publicamente passam por validação editorial e incorporam a Assinatura Sonora Oficial da NIL-SON MUSIC através de processamento de áudio dedicado, protegendo a identidade da curadoria e valorizando cada lançamento.',
      ],
    },
    'legal-contact': {
      eyebrow: 'Atendimento & Parcerias',
      title: 'Contactos Oficiais',
      paragraphs: [
        'Para envio de lançamentos, parcerias comerciais, anúncios publicitários ou pedidos de remoção editorial, entre em contacto pelos nossos canais directos.',
      ],
    },
    'legal-privacy': {
      eyebrow: 'Conformidade e Dados',
      title: 'Política de Privacidade',
      paragraphs: [
        'Os ouvintes podem explorar músicas, ouvir em streaming, descarregar faixas e criar colecções locais sem necessidade de criar conta.',
        'Os dados fornecidos voluntariamente no formulário "Enviar Música" ou no registo de artista (nome artístico, WhatsApp, e-mail e créditos da obra) são utilizados exclusivamente para análise editorial, contacto sobre a publicação e créditos públicos na ficha da faixa.',
        'Quando integrados serviços de análise (Google Analytics 4) ou publicidade (Google AdSense), o tratamento segue as definições padrão do navegador e consentimento aplicável.',
      ],
    },
    'legal-terms': {
      eyebrow: 'Regras da Plataforma',
      title: 'Termos de Utilização',
      paragraphs: [
        'Ao submeter uma obra musical na NIL-SON MUSIC, o proponente declara deter os direitos necessários para a sua divulgação digital gratuita e autoriza expressamente a incorporação automática da Assinatura Sonora Oficial NIL-SON MUSIC na versão pública de download.',
        'A equipa editorial reserva-se o direito de recusar ou remover conteúdos que violem direitos de autor de terceiros ou não cumpram os requisitos técnicos de áudio.',
      ],
    },
  };

  const info = contentMap[mode];

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#575757] hover:text-[#121212] dark:text-[#A1A1A1] dark:hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar</span>
      </button>

      <div className="rounded-3xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-xs dark:shadow-none p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#8A6500] dark:text-[#FFD600]">{info.eyebrow}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#121212] dark:text-white">
            {info.title}
          </h1>
        </div>

        <div className="space-y-4 text-sm sm:text-base text-[#575757] dark:text-[#A1A1A1] leading-relaxed">
          {info.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        {mode === 'legal-contact' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <a
              href="https://wa.me/244948352425"
              target="_blank"
              rel="noopener noreferrer"
              className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#202020] border border-black/10 dark:border-white/10 hover:border-[#C79A00] dark:hover:border-[#FFD600] flex items-center gap-3 transition-colors"
            >
              <Phone className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600]" />
              <div>
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">WhatsApp Oficial</p>
                <p className="text-sm font-semibold text-[#121212] dark:text-white">+244 948 352 425</p>
              </div>
            </a>

            <button
              type="button"
              onClick={() => onNavigate('submit-music')}
              className="p-4 rounded-2xl bg-[#F5F5F2] dark:bg-[#202020] border border-black/10 dark:border-white/10 hover:border-[#C79A00] dark:hover:border-[#FFD600] flex items-center gap-3 text-left transition-colors"
            >
              <Mail className="w-5 h-5 text-[#8A6500] dark:text-[#FFD600]" />
              <div>
                <p className="text-xs text-[#575757] dark:text-[#A1A1A1]">Submissão de Lançamentos</p>
                <p className="text-sm font-semibold text-[#121212] dark:text-white">Ir para Enviar Música →</p>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
