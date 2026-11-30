import { Component, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { FooterComponent } from '../../../shared/components/footer/footer.component';
import { CotizadorBotComponent, CotizacionResultado } from '../components/cotizador-bot/cotizador-bot.component';
import { ReservaService } from '../../../core/services/reserva.service';
import { CrearReservaRequest, ReservaItem } from '../../../core/models/reserva.models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NavbarComponent,
    FooterComponent,
    CotizadorBotComponent
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  private readonly reservaService = inject(ReservaService);

  @ViewChild(CotizadorBotComponent) chatbot!: CotizadorBotComponent;

  // Formulario de reserva
  clientName = '';
  clientPhone = '';
  serviceSelect = '';
  bookingDate = '';
  bookingTime = '';
  clientMessage = '';

  readonly isSubmitting = signal<boolean>(false);
  readonly bookingSuccess = signal<boolean>(false);
  readonly reservaCreada = signal<ReservaItem | null>(null);

  // Cotización aplicada desde el bot
  readonly cotizacionAplicada = signal<CotizacionResultado | null>(null);

  openChatbot(): void {
    if (this.chatbot) {
      this.chatbot.openChat();
    }
  }

  preselectService(serviceName: string): void {
    this.serviceSelect = serviceName;
    const el = document.getElementById('reserva');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  onCotizacionRecibida(cot: CotizacionResultado): void {
    this.cotizacionAplicada.set(cot);
    this.serviceSelect = cot.tecnica === 'Esculpidas' ? 'Uñas Esculpidas' : (cot.tecnica === 'Soft Gel' ? 'Soft Gel Tips' : (cot.tecnica === 'Kapping' ? 'Kapping Gel' : 'Manicura Semipermanente'));
  }

  quitarCotizacion(): void {
    this.cotizacionAplicada.set(null);
  }

  handleBookingSubmit(event: Event): void {
    event.preventDefault();
    if (!this.clientName.trim() || !this.clientPhone.trim() || !this.bookingDate || !this.bookingTime || !this.serviceSelect) {
      return;
    }

    this.isSubmitting.set(true);

    const cot = this.cotizacionAplicada();
    const totalPrecio = cot ? cot.precioTotal : this.calcularPrecioEstimado(this.serviceSelect);

    const req: CrearReservaRequest = {
      nombreCliente: this.clientName.trim(),
      telefono: this.clientPhone.trim(),
      fecha: this.bookingDate,
      franjaHoraria: this.bookingTime.split(' ')[0], // extrae hora o texto
      servicio: cot ? cot.resumenServicio : this.serviceSelect,
      total: totalPrecio,
      notas: `Reserva web. ${this.clientMessage.trim()}`
    };

    this.reservaService.crear(req).subscribe({
      next: (reserva) => {
        this.isSubmitting.set(false);
        this.reservaCreada.set(reserva);
        this.bookingSuccess.set(true);
      },
      error: () => {
        // Fallback local si la API está desconectada
        this.isSubmitting.set(false);
        const reservaMock: ReservaItem = {
          id: Math.floor(Math.random() * 900) + 100,
          nombreCliente: this.clientName,
          telefono: this.clientPhone,
          fecha: this.bookingDate,
          franjaHoraria: this.bookingTime,
          servicio: cot ? cot.resumenServicio : this.serviceSelect,
          total: totalPrecio,
          deposito: 20,
          saldo: totalPrecio - 20,
          estado: 'Pendiente',
          notas: this.clientMessage,
          fechaCreacion: new Date().toISOString(),
          turno: this.bookingTime
        };
        this.reservaCreada.set(reservaMock);
        this.bookingSuccess.set(true);
      }
    });
  }

  getWhatsAppLink(): string {
    const res = this.reservaCreada();
    if (!res) return '#';

    const texto = `¡Hola Naomi! 👋 Acabo de registrar mi solicitud de reserva en la web:
📅 *Fecha:* ${res.fecha}
⏰ *Turno:* ${res.franjaHoraria}
💅 *Servicio:* ${res.servicio}
💰 *Total:* S/. ${res.total.toFixed(2)}
👤 *Nombre:* ${res.nombreCliente}
📱 *Teléfono:* ${res.telefono}

Envío este mensaje para coordinar la transferencia de los S/. 20.00 de abono y asegurar mi cupo en la agenda. ¡Muchas gracias!`;

    return `https://wa.me/51921319293?text=${encodeURIComponent(texto)}`;
  }

  reiniciarFormularioReserva(): void {
    this.bookingSuccess.set(false);
    this.reservaCreada.set(null);
    this.cotizacionAplicada.set(null);
    this.clientName = '';
    this.clientPhone = '';
    this.serviceSelect = '';
    this.bookingDate = '';
    this.bookingTime = '';
    this.clientMessage = '';
  }

  private calcularPrecioEstimado(servicio: string): number {
    switch (servicio) {
      case 'Manicura Semipermanente': return 45;
      case 'Kapping Gel': return 65;
      case 'Soft Gel Tips': return 90;
      case 'Uñas Esculpidas': return 120;
      case 'Pedicura Spa': return 45;
      case 'Pedicura Completa con Semipermanente': return 65;
      case 'Lifting de Pestañas': return 70;
      case 'Laminado de Cejas': return 55;
      case 'Combo Lifting + Laminado': return 110;
      case 'Depilación Facial con Cera': return 25;
      case 'Retiro de Esmalte o Uñas': return 20;
      default: return 50;
    }
  }
}
