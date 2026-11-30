import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CotizadorBotComponent } from './cotizador-bot.component';
import { CatalogoService } from '../../../../core/services/catalogo.service';
import { CotizacionResponse } from '../../../../core/models/cotizador.models';

describe('CotizadorBotComponent', () => {
  let component: CotizadorBotComponent;
  let catalogoServiceSpy: { calcularCotizacion: any };

  const mockCotizacion: CotizacionResponse = {
    tecnica: 'Soft Gel',
    precioBase: 90,
    largo: 2,
    precioLargo: 15,
    nailArt: 'Intermedio',
    precioNailArt: 15,
    retiro: true,
    precioRetiro: 20,
    total: 140,
    deposito: 20,
    saldo: 120,
    duracionMinutos: 90
  };

  beforeEach(async () => {
    catalogoServiceSpy = {
      calcularCotizacion: () => of(mockCotizacion)
    };

    await TestBed.configureTestingModule({
      imports: [CotizadorBotComponent],
      providers: [
        { provide: CatalogoService, useValue: catalogoServiceSpy }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(CotizadorBotComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize closed at step 1 with initial greeting', () => {
    expect(component).toBeTruthy();
    expect(component.isOpen()).toBe(false);
    expect(component.pasoActual()).toBe(1);
    expect(component.historial().length).toBe(1);
    expect(component.historial()[0].tipo).toBe('bot');
  });

  it('should toggle chat window open and closed', () => {
    component.toggleChat();
    expect(component.isOpen()).toBe(true);
    component.closeChat();
    expect(component.isOpen()).toBe(false);
    component.openChat();
    expect(component.isOpen()).toBe(true);
  });

  it('should advance step and record option selection', () => {
    component.seleccionarOpcion({ label: 'Kapping Gel (Refuerzo)', value: 'Kapping', badge: 'Desde S/. 65' });
    expect(component.pasoActual()).toBe(2);
    expect(component.seleccion().tecnica).toBe('Kapping');
    expect(component.historial().some(m => m.tipo === 'user' && m.texto.includes('Kapping'))).toBe(true);
  });

  it('should calculate cotizacion and show result card at end of flow', () => {
    component.seleccionarOpcion({ label: 'Soft Gel', value: 'Soft Gel', badge: 'Desde S/. 90' });
    component.seleccionarOpcion({ label: 'Medio', value: 'Medio', badge: '+S/. 15' });
    component.seleccionarOpcion({ label: 'Francesita', value: 'Francesita', badge: '+S/. 15' });
    component.seleccionarOpcion({ label: 'Sin retiro', value: 'Ninguno', badge: 'Sin retiro' });

    expect(component.cotizacion()).toBeTruthy();
    expect(component.cotizacion()?.precioTotal).toBe(140);
  });

  it('should emit aplicarCotizacion and close chat on agendarConPresupuesto', () => {
    let emitida: any = null;
    component.aplicarCotizacion.subscribe(val => {
      emitida = val;
    });

    component.cotizacion.set({
      precioTotal: 140,
      duracionMinutos: 90,
      precioFormateado: 'S/. 140.00',
      duracionFormateada: '90m',
      resumenServicio: 'Soft Gel',
      tecnica: 'Soft Gel',
      largo: 'Medio',
      nailArt: 'Francesita',
      retiro: 'Ninguno'
    });

    component.openChat();
    component.agendarConPresupuesto();

    expect(emitida).toBeTruthy();
    expect(component.isOpen()).toBe(false);
  });
});
