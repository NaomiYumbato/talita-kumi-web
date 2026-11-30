import { Component, EventEmitter, Input, Output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReservaItem, EstadoReserva } from '../../../../core/models/reserva.models';

@Component({
  selector: 'app-reservas-tabla',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reservas-tabla.component.html',
  styleUrl: './reservas-tabla.component.scss'
})
export class ReservasTablaComponent {
  @Input() set reservas(val: ReservaItem[]) {
    this.rawReservas.set(val || []);
  }

  @Output() estadoCambiado = new EventEmitter<{ id: number; nuevoEstado: EstadoReserva }>();
  @Output() notasActualizadas = new EventEmitter<{ id: number; notas: string }>();

  readonly rawReservas = signal<ReservaItem[]>([]);
  readonly filtroTexto = signal<string>('');
  readonly filtroEstado = signal<string>('Todas');
  readonly filtroFecha = signal<string>('');

  readonly notaModalReserva = signal<ReservaItem | null>(null);
  readonly notaTexto = signal<string>('');

  readonly estadosDisponibles: EstadoReserva[] = ['Pendiente', 'Confirmada', 'Finalizada', 'Cancelada'];

  limpiarFiltros(): void {
    this.filtroTexto.set('');
    this.filtroEstado.set('Todas');
    this.filtroFecha.set('');
  }

  abrirModalNota(reserva: ReservaItem): void {
    this.notaModalReserva.set(reserva);
    this.notaTexto.set(reserva.notas || '');
  }

  cerrarModalNota(): void {
    this.notaModalReserva.set(null);
    this.notaTexto.set('');
  }

  guardarNota(): void {
    const res = this.notaModalReserva();
    if (res) {
      this.notasActualizadas.emit({ id: res.id, notas: this.notaTexto() });
      this.cerrarModalNota();
    }
  }

  readonly reservasFiltradas = computed(() => {
    let list = this.rawReservas();
    const texto = this.filtroTexto().toLowerCase().trim();
    const estado = this.filtroEstado();
    const fecha = this.filtroFecha();

    if (texto) {
      list = list.filter(r =>
        r.nombreCliente.toLowerCase().includes(texto) ||
        r.telefono.includes(texto) ||
        r.servicio.toLowerCase().includes(texto)
      );
    }

    if (estado !== 'Todas') {
      list = list.filter(r => r.estado === estado);
    }

    if (fecha) {
      list = list.filter(r => r.fecha === fecha);
    }

    return list;
  });

  onCambioEstado(reserva: ReservaItem, nuevoEstado: string): void {
    if (reserva.estado !== nuevoEstado) {
      this.estadoCambiado.emit({ id: reserva.id, nuevoEstado: nuevoEstado as EstadoReserva });
    }
  }

  onBlurNotas(reserva: ReservaItem, event: Event): void {
    const input = event.target as HTMLInputElement;
    const nuevasNotas = input.value.trim();
    if (reserva.notas !== nuevasNotas) {
      this.notasActualizadas.emit({ id: reserva.id, notas: nuevasNotas });
    }
  }

  getWhatsAppLink(reserva: ReservaItem): string {
    const cleanPhone = reserva.telefono.replace(/[^0-9]/g, '');
    const phoneWithCountry = cleanPhone.startsWith('51') ? cleanPhone : `51${cleanPhone}`;
    const text = encodeURIComponent(
      `¡Hola ${reserva.nombreCliente}! Te saludamos de Talita Kumi Studio. Confirmamos tu cita para el ${reserva.fecha} a las ${reserva.franjaHoraria} hrs (${reserva.servicio}). ¿Tienes alguna consulta previa?`
    );
    return `https://wa.me/${phoneWithCountry}?text=${text}`;
  }

  getEstadoBadgeClass(estado: string): string {
    switch (estado) {
      case 'Pendiente': return 'badge-pendiente';
      case 'Confirmada': return 'badge-confirmada';
      case 'Finalizada': return 'badge-finalizada';
      case 'Cancelada': return 'badge-cancelada';
      default: return 'bg-secondary';
    }
  }
}
