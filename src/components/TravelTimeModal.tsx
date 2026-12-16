import { useState } from 'react';
import { Flight, TransportMode } from '../types/flight';
import { formatTerminalLabel } from '../utils/timing';

interface TravelTimeModalProps {
  flight: Flight;
  onClose: () => void;
  onSave: (travelMinutes: number, transportMode: TransportMode) => void;
}

const MODES: { id: TransportMode; label: string; icon: string }[] = [
  { id: 'car', label: 'Voiture', icon: 'directions_car' },
  { id: 'motorbike_taxi', label: 'Zémidjan', icon: 'two_wheeler' },
  { id: 'taxi', label: 'Taxi', icon: 'local_taxi' },
  { id: 'transit', label: 'Transport public', icon: 'train' },
];

const PRESETS = [20, 30, 35, 45, 60];

export function TravelTimeModal({ flight, onClose, onSave }: TravelTimeModalProps) {
  const [minutes, setMinutes] = useState<number>(flight.travelMinutes);
  const [mode, setMode] = useState<TransportMode>(flight.transportMode);

  const terminalLabel = formatTerminalLabel(flight.destinationCode, flight.terminal);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="travel-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t sm:border border-light-outline-variant dark:border-dark-outline-variant rounded-t-3xl sm:rounded-2xl p-5 flex flex-col gap-5">
        <div className="w-10 h-1 bg-light-outline-variant dark:bg-dark-outline-variant rounded-full mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="travel-modal-title"
              className="font-headline text-[20px] leading-[26px] font-semibold text-light-on-surface dark:text-dark-on-surface"
            >
              Temps de trajet
            </h2>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              Jusqu’au terminal {terminalLabel} ({flight.flightNumber})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-10 h-10 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Transport Mode */}
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Mode de transport
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {MODES.map((item) => {
              const selected = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl border text-[12px] font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Duration Slider & Stepper */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Durée estimée
            </span>
            <span className="font-mono text-[20px] font-semibold text-light-primary dark:text-dark-primary tabular-nums">
              {minutes} min
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMinutes((prev) => Math.max(5, prev - 5))}
              aria-label="Retirer 5 minutes"
              className="w-11 h-11 rounded-full border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                remove
              </span>
            </button>

            <input
              type="range"
              min={5}
              max={120}
              step={1}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              aria-label="Durée du trajet en minutes"
              className="flex-1 accent-light-primary dark:accent-dark-primary cursor-pointer"
            />

            <button
              type="button"
              onClick={() => setMinutes((prev) => Math.min(120, prev + 5))}
              aria-label="Ajouter 5 minutes"
              className="w-11 h-11 rounded-full border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setMinutes(preset)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold tabular-nums border transition-colors cursor-pointer ${
                  minutes === preset
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                {preset} min
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => onSave(minutes, mode)}
            className="flex-1 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold hover:bg-light-primary-container dark:hover:opacity-90 cursor-pointer"
          >
            Appliquer
          </button>
        </div>
      </div>
    </div>
  );
}
