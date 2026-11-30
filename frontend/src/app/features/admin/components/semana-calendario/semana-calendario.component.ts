import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SemanaAgenda, DiaAgenda, FranjaHoraria, ReservaItem } from '../../../../core/models/reserva.models';

@Component({
  selector: 'app-semana-calendario',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './semana-calendario.component.html',
  styleUrl: './semana-calendario.component.scss'
})
export class SemanaCalendarioComponent {
  @Input() semana: SemanaAgenda | null = null;
  @Input() reservas: ReservaItem[] = [];
  @Output() seleccionarReserva = new EventEmitter<ReservaItem>();
  @Output() slotClick = new EventEmitter<{ fecha: string; franja: string }>();

  readonly turnos = [
    { id: 'Mañana', nombre: 'Mañana (09:00 - 13:00)', horas: ['09:00', '10:00', '11:00', '12:00'] },
    { id: 'Tarde 1', nombre: 'Tarde 1 (14:00 - 17:00)', horas: ['14:00', '15:00', '16:00'] },
    { id: 'Tarde 2', nombre: 'Tarde 2 (17:00 - 20:00)', horas: ['17:00', '18:00', '19:00'] }
  ];

  readonly hoyIso = new Date().toISOString().split('T')[0];

  isHoy(dia: DiaAgenda): boolean {
    return dia.fecha === this.hoyIso;
  }

  getCitas(fecha: string, turnoId: string): ReservaItem[] {
    return this.reservas.filter(r => r.fecha === fecha && r.turno === turnoId);
  }

  tieneSoloCanceladas(fecha: string, turnoId: string): boolean {
    const citas = this.getCitas(fecha, turnoId);
    return citas.length > 0 && citas.every(c => c.estado === 'Cancelada');
  }

  onCardClick(reserva: ReservaItem, event: MouseEvent): void {
    event.stopPropagation();
    this.seleccionarReserva.emit(reserva);
  }

  onSlotClick(dia: DiaAgenda, hora: string): void {
    this.slotClick.emit({ fecha: dia.fecha, franja: hora });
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
