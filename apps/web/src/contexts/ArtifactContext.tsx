"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface ArtifactContextValue {
  currentArtifactId: string | null;
  setCurrentArtifact: (artifactId: string) => void;
}

const ArtifactContext = createContext<ArtifactContextValue | undefined>(undefined);

interface ArtifactProviderProps {
  children: ReactNode;
  initialArtifactId?: string | null;
}

export function ArtifactProvider({ children, initialArtifactId = null }: ArtifactProviderProps) {
  const [currentArtifactId, setCurrentArtifactId] = useState<string | null>(initialArtifactId);

  const setCurrentArtifact = useCallback((artifactId: string) => {
    setCurrentArtifactId(artifactId);
  }, []);

  return (
    <ArtifactContext.Provider value={{ currentArtifactId, setCurrentArtifact }}>
      {children}
    </ArtifactContext.Provider>
  );
}

export function useArtifactContext() {
  const context = useContext(ArtifactContext);
  if (!context) {
    throw new Error('useArtifactContext must be used within an ArtifactProvider');
  }
  return context;
}
