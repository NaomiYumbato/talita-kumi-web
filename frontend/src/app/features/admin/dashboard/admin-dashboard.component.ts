import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReservaService } from '../../../core/services/reserva.service';
import { AuthService } from '../../../core/services/auth.service';
import { SemanaAgenda, ReservaItem, EstadoReserva } from '../../../core/models/reserva.models';
import { SemanaCalendarioComponent } from '../components/semana-calendario/semana-calendario.component';
import { ReservasTablaComponent } from '../components/reservas-tabla/reservas-tabla.component';
import { ModalCrearReservaComponent } from '../components/modal-crear-reserva/modal-crear-reserva.component';
import { ModalPerfilComponent } from '../components/modal-perfil/modal-perfil.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    SemanaCalendarioComponent,
    ReservasTablaComponent,
    ModalCrearReservaComponent,
    ModalPerfilComponent
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss'
})
export class AdminDashboardComponent implements OnInit {
  private readonly reservaService = inject(ReservaService);
  readonly authService = inject(AuthService);

  readonly semana = signal<SemanaAgenda | null>(null);
  readonly reservas = signal<ReservaItem[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly vistaActual = signal<'calendario' | 'tabla'>('calendario');

  readonly fechaReferencia = signal<Date>(new Date());

  readonly isModalCrearOpen = signal<boolean>(false);
  readonly isModalPerfilOpen = signal<boolean>(false);
  readonly citaSeleccionada = signal<ReservaItem | null>(null);

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.isLoading.set(true);
    const fechaIso = this.fechaReferencia().toISOString().split('T')[0];

    this.reservaService.obtenerSemana(fechaIso).subscribe({
      next: (sem) => {
        this.semana.set(sem);
      },
      error: () => this.isLoading.set(false)
    });

    this.reservaService.obtenerTodas().subscribe({
      next: (resList) => {
        this.reservas.set(resList);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  cambiarSemana(diasOffset: number): void {
    const cur = new Date(this.fechaReferencia());
    cur.setDate(cur.getDate() + diasOffset);
    this.fechaReferencia.set(cur);
    this.cargarDatos();
  }

  irAHoy(): void {
    this.fechaReferencia.set(new Date());
    this.cargarDatos();
  }

  onCambioEstado(event: { id: number; nuevoEstado: EstadoReserva }): void {
    this.reservaService.cambiarEstado(event.id, event.nuevoEstado).subscribe({
      next: () => {
        this.cargarDatos();
      }
    });
  }

  onNotasActualizadas(event: { id: number; notas: string }): void {
    this.reservaService.actualizarNotas(event.id, event.notas).subscribe({
      next: () => {
        this.cargarDatos();
      }
    });
  }

  onSlotClick(event: { fecha: string; franja: string }): void {
    this.isModalCrearOpen.set(true);
  }

  onSeleccionarReserva(reserva: ReservaItem): void {
    this.citaSeleccionada.set(reserva);
  }

  getWhatsAppLink(reserva: ReservaItem): string {
    const cleanPhone = (reserva.telefono || '').replace(/[^0-9]/g, '');
    const phoneWithCountry = cleanPhone.startsWith('51') ? cleanPhone : `51${cleanPhone}`;
    const text = encodeURIComponent(
      `¡Hola ${reserva.nombreCliente}! Te saludamos de Talita Kumi Studio sobre tu cita agendada para el ${reserva.fecha} (${reserva.servicio}).`
    );
    return `https://wa.me/${phoneWithCountry}?text=${text}`;
  }
}
