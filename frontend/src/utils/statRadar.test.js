import { describe, expect, it } from 'vitest';
import { radarMax, radarPoint, radarPolygon } from './statRadar';

const frame = { cx: 100, cy: 100, radius: 50 };

describe('hexágono de atributos', () => {
  it('o teto acompanha o maior valor, em degraus de 50 e no mínimo 150', () => {
    expect(radarMax([{ hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 }])).toBe(150);
    expect(radarMax([{ hp: 255, atk: 10, def: 10, spa: 75, spd: 135, spe: 55 }, null])).toBe(300);
    expect(radarMax([{ hp: 108, atk: 130, def: 95, spa: 80, spd: 85, spe: 102 }, { hp: 87, atk: 60, def: 95, spa: 133, spd: 91, spe: 84 }])).toBe(150);
  });

  it('HP fica no alto e a Velocidade embaixo', () => {
    expect(radarPoint(0, 1, frame).map(Math.round)).toEqual([100, 50]);
    expect(radarPoint(3, 1, frame).map(Math.round)).toEqual([100, 150]);
  });

  it('o polígono tem um vértice por atributo, no raio proporcional', () => {
    const points = radarPolygon({ hp: 150, atk: 0, def: 0, spa: 0, spd: 0, spe: 75 }, 150, frame).split(' ');
    expect(points).toHaveLength(6);
    expect(points[0]).toBe('100.0,50.0');
    expect(points[3]).toBe('100.0,125.0');
  });
});
