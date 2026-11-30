import { Component, EventEmitter, Output, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CatalogoService } from '../../../../core/services/catalogo.service';

export interface ChatMensaje {
  tipo: 'bot' | 'user';
  texto: string;
}

export interface ChatOpcion {
  label: string;
  value: string;
  badge: string;
}

export interface CotizacionResultado {
  precioTotal: number;
  duracionMinutos: number;
  precioFormateado: string;
  duracionFormateada: string;
  resumenServicio: string;
  tecnica: string;
  largo: string;
  nailArt: string;
  retiro: string;
}

@Component({
  selector: 'app-cotizador-bot',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cotizador-bot.component.html',
  styleUrl: './cotizador-bot.component.scss'
})
export class CotizadorBotComponent {
  private readonly catalogoService = inject(CatalogoService);

  @Output() aplicarCotizacion = new EventEmitter<CotizacionResultado>();

  readonly isOpen = signal<boolean>(false);
  readonly pasoActual = signal<number>(1);
  readonly isCalculando = signal<boolean>(false);

  readonly historial = signal<ChatMensaje[]>([
    {
      tipo: 'bot',
      texto: '¡Hola! 🌸 Soy la asistente de <strong>Talita Kumi</strong>. Te ayudo a cotizar tu diseño de uñas en 30 segundos.<br><br>¿Qué técnica base deseas realizarte?'
    }
  ]);

  readonly seleccion = signal<{ tecnica: string; largo: string; nailArt: string; retiro: string }>({
    tecnica: '',
    largo: '',
    nailArt: '',
    retiro: ''
  });

  readonly cotizacion = signal<CotizacionResultado | null>(null);

  readonly pasosConfig = [
    {
      paso: 1,
      key: 'tecnica',
      pregunta: '¡Hola! 🌸 Soy la asistente de <strong>Talita Kumi</strong>. Te ayudo a cotizar tu diseño de uñas en 30 segundos.<br><br>¿Qué técnica base deseas realizarte?',
      opciones: [
        { label: 'Manicura Semipermanente', value: 'Semipermanente', badge: 'Desde S/. 45' },
        { label: 'Kapping Gel (Refuerzo)', value: 'Kapping', badge: 'Desde S/. 65' },
        { label: 'Soft Gel Tips (Extensiones)', value: 'Soft Gel', badge: 'Desde S/. 90' },
        { label: 'Uñas Esculpidas (Acrílico)', value: 'Esculpidas', badge: 'Desde S/. 120' }
      ]
    },
    {
      paso: 2,
      key: 'largo',
      pregunta: '¡Gran elección! ✨ ¿Qué largo prefieres para tus uñas?',
      opciones: [
        { label: 'Natural / Corto (N° 0)', value: 'Natural', badge: '+S/. 0' },
        { label: 'Largo Medio (N° 1 a 2)', value: 'Medio', badge: '+S/. 15' },
        { label: 'Largo Extremo / XL (N° 3 a 5)', value: 'XL', badge: '+S/. 30' }
      ]
    },
    {
      paso: 3,
      key: 'nailArt',
      pregunta: '¡Perfecto! 🎨 Ahora cuéntame qué nivel de diseño o arte deseas:',
      opciones: [
        { label: 'Color Liso / Básico (1 o 2 tonos)', value: 'Liso', badge: '+S/. 0' },
        { label: 'Francesita / Cat Eye / 2 Uñas Decoradas', value: 'Francesita', badge: '+S/. 15' },
        { label: 'Full Nail Art / 3D / Cristales / Mano Alzada', value: 'Full Arte', badge: '+S/. 35' }
      ]
    },
    {
      paso: 4,
      key: 'retiro',
      pregunta: 'Última pregunta: ¿Tienes algún producto anterior en tus uñas que debamos retirar?',
      opciones: [
        { label: 'No, mis uñas están limpias', value: 'Ninguno', badge: 'Sin retiro' },
        { label: 'Sí, esmalte semipermanente anterior', value: 'Semipermanente', badge: '+S/. 10' },
        { label: 'Sí, acrílico o soft gel de otro salón', value: 'Esculpidas', badge: '+S/. 20' }
      ]
    }
  ];

  readonly opcionesPasoActual = computed<ChatOpcion[]>(() => {
    const config = this.pasosConfig.find(p => p.paso === this.pasoActual());
    return config ? config.opciones : [];
  });

  toggleChat(): void {
    this.isOpen.update(v => !v);
  }

  openChat(): void {
    this.isOpen.set(true);
  }

  closeChat(): void {
    this.isOpen.set(false);
  }

  seleccionarOpcion(opcion: ChatOpcion): void {
    const config = this.pasosConfig.find(p => p.paso === this.pasoActual());
    if (!config) return;

    this.seleccion.update(s => ({ ...s, [config.key]: opcion.value }));

    // Agregar mensaje del usuario
    this.historial.update(h => [...h, { tipo: 'user', texto: opcion.label }]);

    const siguientePaso = this.pasoActual() + 1;
    this.pasoActual.set(siguientePaso);

    if (siguientePaso <= 4) {
      const sigConfig = this.pasosConfig.find(p => p.paso === siguientePaso);
      if (sigConfig) {
        setTimeout(() => {
          this.historial.update(h => [...h, { tipo: 'bot', texto: sigConfig.pregunta }]);
        }, 300);
      }
    } else {
      this.finalizarCotizacion();
    }
  }

  finalizarCotizacion(): void {
    this.isCalculando.set(true);
    this.historial.update(h => [...h, { tipo: 'bot', texto: 'Calculando tu presupuesto en tiempo real... ⏳' }]);

    const sel = this.seleccion();
    let largoNum = 0;
    if (sel.largo === 'Medio') largoNum = 2;
    if (sel.largo === 'XL') largoNum = 4;

    const request = {
      tecnica: sel.tecnica,
      largo: largoNum,
      nailArt: sel.nailArt === 'Full Arte' ? 'Avanzado' : (sel.nailArt === 'Francesita' ? 'Intermedio' : 'Básico'),
      retiro: sel.retiro !== 'Ninguno'
    };

    this.catalogoService.calcularCotizacion(request).subscribe({
      next: (resp) => {
        this.isCalculando.set(false);
        const resultado: CotizacionResultado = {
          precioTotal: resp.total,
          duracionMinutos: resp.duracionMinutos,
          precioFormateado: `S/. ${resp.total.toFixed(2)}`,
          duracionFormateada: `${resp.duracionMinutos}m`,
          resumenServicio: `${sel.tecnica} (Largo ${sel.largo}, Arte ${sel.nailArt})`,
          tecnica: sel.tecnica,
          largo: sel.largo,
          nailArt: sel.nailArt,
          retiro: sel.retiro
        };
        this.cotizacion.set(resultado);
      },
      error: () => {
        // Fallback exacto como en .NET
        this.isCalculando.set(false);
        let precio = 45;
        let duracion = 60;
        if (sel.tecnica === 'Kapping') { precio = 65; duracion = 75; }
        if (sel.tecnica === 'Soft Gel') { precio = 90; duracion = 90; }
        if (sel.tecnica === 'Esculpidas') { precio = 120; duracion = 120; }

        if (sel.largo === 'Medio') { precio += 15; duracion += 15; }
        if (sel.largo === 'XL') { precio += 30; duracion += 30; }

        if (sel.nailArt === 'Francesita') { precio += 15; duracion += 20; }
        if (sel.nailArt === 'Full Arte') { precio += 35; duracion += 40; }

        if (sel.retiro === 'Semipermanente') { precio += 10; duracion += 20; }
        if (sel.retiro === 'Esculpidas') { precio += 20; duracion += 30; }

        const resultado: CotizacionResultado = {
          precioTotal: precio,
          duracionMinutos: duracion,
          precioFormateado: `S/. ${precio.toFixed(2)}`,
          duracionFormateada: `${duracion}m`,
          resumenServicio: `${sel.tecnica} (Largo ${sel.largo}, Arte ${sel.nailArt})`,
          tecnica: sel.tecnica,
          largo: sel.largo,
          nailArt: sel.nailArt,
          retiro: sel.retiro
        };
        this.cotizacion.set(resultado);
      }
    });
  }

  agendarConPresupuesto(): void {
    const res = this.cotizacion();
    if (res) {
      this.aplicarCotizacion.emit(res);
      this.closeChat();
      const el = document.getElementById('reserva');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }

  reiniciarChat(): void {
    this.pasoActual.set(1);
    this.cotizacion.set(null);
    this.isCalculando.set(false);
    this.seleccion.set({ tecnica: '', largo: '', nailArt: '', retiro: '' });
    this.historial.set([
      {
        tipo: 'bot',
        texto: '¡Hola! 🌸 Soy la asistente de <strong>Talita Kumi</strong>. Te ayudo a cotizar tu diseño de uñas en 30 segundos.<br><br>¿Qué técnica base deseas realizarte?'
      }
    ]);
  }
}
