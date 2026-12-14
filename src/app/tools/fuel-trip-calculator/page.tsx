'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import { ArrowLeft, Fuel, DollarSign, Users, MapPin, Navigation, Car, Sparkles, ShieldCheck, ChevronDown } from 'lucide-react';
import AdBanner from '@/components/AdBanner';

const CURRENCIES = [
  { symbol: '₹', code: 'INR', label: 'INR (₹)' },
  { symbol: '$', code: 'USD', label: 'USD ($)' },
  { symbol: '€', code: 'EUR', label: 'EUR (€)' },
  { symbol: '£', code: 'GBP', label: 'GBP (£)' },
  { symbol: 'C$', code: 'CAD', label: 'CAD (C$)' },
  { symbol: 'A$', code: 'AUD', label: 'AUD (A$)' },
  { symbol: '¥', code: 'JPY', label: 'JPY (¥)' },
  { symbol: 'AED', code: 'AED', label: 'AED (د.إ)' },
  { symbol: 'SAR', code: 'SAR', label: 'SAR (﷼)' },
  { symbol: 'CHF', code: 'CHF', label: 'CHF' },
  { symbol: 'S$', code: 'SGD', label: 'SGD (S$)' },
  { symbol: 'NZ$', code: 'NZD', label: 'NZD (NZ$)' },
];

export default function FuelTripCalculatorPage() {
  const [currencySymbol, setCurrencySymbol] = useState<string>('₹');
  const [distance, setDistance] = useState<number>(180);
  const [distanceUnit, setDistanceUnit] = useState<'km' | 'miles'>('km');
  const [fuelEfficiency, setFuelEfficiency] = useState<number>(14); // km/l or mpg
  const [fuelPrice, setFuelPrice] = useState<number>(1.45); // price per liter or gallon
  const [tollsAndParking, setTollsAndParking] = useState<number>(15);
  const [passengers, setPassengers] = useState<number>(3);
  const [isRoundTrip, setIsRoundTrip] = useState<boolean>(true);

  // Calculations
  const effectiveDistance = isRoundTrip ? distance * 2 : distance;
  const fuelNeeded = fuelEfficiency > 0 ? effectiveDistance / fuelEfficiency : 0;
  const totalFuelCost = fuelNeeded * fuelPrice;
  const totalTripCost = totalFuelCost + tollsAndParking;
  const costPerPassenger = passengers > 0 ? totalTripCost / passengers : totalTripCost;

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Fuel Cost & Trip Mileage Calculator" slug="fuel-trip-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200/80 mb-3">
          <Car className="w-3.5 h-3.5" />
          <span>Drivers, Logistics & Road Trips • Instant Mileage Cost</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Fuel Cost & Trip Mileage Calculator
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Calculate trip fuel expenses, required fuel volume, toll add-ons, and fair passenger splits in km or miles.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left Inputs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-3">
            <h3 className="font-bold text-base text-slate-800">
              Trip & Vehicle Parameters
            </h3>
            {/* Currency Selector */}
            <div className="relative">
              <select
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="pl-3 pr-8 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-white text-xs font-bold text-slate-700 hover:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 cursor-pointer appearance-none shadow-2xs transition-colors"
                title="Select Currency"
              >
                {CURRENCIES.map((curr) => (
                  <option key={curr.code} value={curr.symbol}>
                    {curr.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Distance & Unit */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-600">Trip One-Way Distance</label>
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setDistanceUnit('km')}
                  className={`px-2 py-0.5 rounded-md font-bold transition-all ${
                    distanceUnit === 'km' ? 'bg-cyan-600 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Kilometers (km)
                </button>
                <button
                  type="button"
                  onClick={() => setDistanceUnit('miles')}
                  className={`px-2 py-0.5 rounded-md font-bold transition-all ${
                    distanceUnit === 'miles' ? 'bg-cyan-600 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Miles
                </button>
              </div>
            </div>
            <input
              type="number"
              min="0"
              value={distance || ''}
              onChange={(e) => setDistance(parseFloat(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base font-bold text-slate-800 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
            />
          </div>

          {/* Round trip toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/60">
            <div className="flex items-center gap-2">
              <Navigation className="w-4 h-4 text-cyan-600" />
              <span className="text-xs font-bold text-slate-700">Calculate as Round Trip (2-way)</span>
            </div>
            <input
              type="checkbox"
              checked={isRoundTrip}
              onChange={(e) => setIsRoundTrip(e.target.checked)}
              className="w-4 h-4 text-cyan-600 rounded border-slate-300 focus:ring-cyan-500 cursor-pointer"
            />
          </div>

          {/* Fuel Efficiency & Fuel Price */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Vehicle Mileage ({distanceUnit === 'km' ? 'km / Liter' : 'MPG'})
              </label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={fuelEfficiency || ''}
                onChange={(e) => setFuelEfficiency(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Fuel Price ({currencySymbol} / {distanceUnit === 'km' ? 'Liter' : 'Gallon'})
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={fuelPrice || ''}
                onChange={(e) => setFuelPrice(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Tolls & Passengers */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Tolls & Parking ({currencySymbol})
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={tollsAndParking || ''}
                onChange={(e) => setTollsAndParking(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Total Passengers (for split)
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={passengers || ''}
                onChange={(e) => setPassengers(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right Output Card */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-cyan-950 via-slate-900 to-indigo-950 text-white rounded-2xl p-6 shadow-md space-y-6">
            <div className="flex items-center justify-between border-b border-cyan-800/60 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                Total Trip Cost Breakdown
              </span>
              <span className="text-[11px] font-medium text-cyan-300 bg-cyan-950/80 border border-cyan-700 px-2 py-0.5 rounded-full">
                {effectiveDistance.toFixed(0)} {distanceUnit} Total
              </span>
            </div>

            <div>
              <span className="text-xs text-cyan-200 block">Total Out-of-Pocket Expense</span>
              <div className="text-4xl font-extrabold text-white mt-1">
                {currencySymbol}{totalTripCost.toFixed(2)}
              </div>
            </div>

            <div className="bg-cyan-900/30 border border-cyan-700/50 rounded-xl p-4">
              <span className="text-xs text-cyan-200 block">Cost Per Person ({passengers} {passengers === 1 ? 'passenger' : 'passengers'}):</span>
              <div className="text-2xl font-bold text-cyan-400 mt-0.5">
                {currencySymbol}{costPerPassenger.toFixed(2)} <span className="text-xs text-cyan-300 font-normal">each</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-cyan-800/60 text-xs">
              <div>
                <span className="text-cyan-300 block">Fuel Needed:</span>
                <span className="text-sm font-bold text-white">
                  {fuelNeeded.toFixed(1)} {distanceUnit === 'km' ? 'Liters' : 'Gallons'}
                </span>
              </div>
              <div>
                <span className="text-cyan-300 block">Pure Fuel Cost:</span>
                <span className="text-sm font-bold text-white">
                  {currencySymbol}{totalFuelCost.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs">
              <ShieldCheck className="w-4 h-4" />
              <span>Zero Tracking & Offline Ready</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Plan your delivery routes, rideshare splits, and long-haul transport budgets without any app signups, GPS tracking, or location telemetry.
            </p>
          </div>
        </div>
      </div>

      <AdBanner slot="in-tool" className="mt-8" />
    </div>
  );
}
