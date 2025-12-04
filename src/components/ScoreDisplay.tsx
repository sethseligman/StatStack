import React, { useEffect, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { useMediaQuery } from 'react-responsive';

// Animation for the QB name to appear first, then fade out
const qbNameAnimationMobile = keyframes`
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) translateY(-80px) scale(0.8);
  }
  10% {
    opacity: 1;
    transform: translate(-50%, -50%) translateY(-100px) scale(1);
  }
  30% {
    opacity: 1;
    transform: translate(-50%, -50%) translateY(-100px) scale(1);
  }
  50% {
    opacity: 0;
    transform: translate(-50%, -50%) translateY(-100px) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) translateY(-100px) scale(1);
  }
`;

const qbNameAnimationDesktop = keyframes`
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) translateY(-100px) scale(0.8);
  }
  10% {
    opacity: 1;
    transform: translate(-50%, -50%) translateY(-120px) scale(1);
  }
  30% {
    opacity: 1;
    transform: translate(-50%, -50%) translateY(-120px) scale(1);
  }
  50% {
    opacity: 0;
    transform: translate(-50%, -50%) translateY(-120px) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) translateY(-120px) scale(1);
  }
`;

// Animation for the score to appear after QB name starts fading
const scoreAnimation = (isMobile: boolean) => keyframes`
  0% {
    top: 40%;
    left: 50%;
    transform: translate(-50%, -50%) scale(1.2);
    opacity: 0;
  }
  20% {
    top: 40%;
    left: 50%;
    transform: translate(-50%, -50%) scale(1.2);
    opacity: 0;
  }
  60% {
    top: 40%;
    left: 50%;
    transform: translate(-50%, -50%) scale(1);
    opacity: 1;
  }
  80% {
    top: 40%;
    left: 50%;
    transform: translate(-50%, -50%) scale(1);
    opacity: 1;
  }
  100% {
    top: ${isMobile ? '64px' : '50%'};
    left: ${isMobile ? 'calc(100% - 100px)' : '44%'};
    transform: ${isMobile ? 
      'translate(-50%, -50%) scale(0.2)' : 
      'translate(-50%, -50%) scale(0.2)'};
    opacity: 0;
  }
`;

const glow = keyframes`
  0% {
    text-shadow: 0 0 20px rgba(76, 175, 80, 0.8), 0 0 40px rgba(76, 175, 80, 0.6);
  }
  50% {
    text-shadow: 0 0 30px rgba(76, 175, 80, 1), 0 0 50px rgba(76, 175, 80, 0.8);
  }
  100% {
    text-shadow: 0 0 20px rgba(76, 175, 80, 0.8), 0 0 40px rgba(76, 175, 80, 0.6);
  }
`;

const ScoreContainer = styled.div<{ $isVisible: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 99999;
  pointer-events: none;
  display: ${props => props.$isVisible ? 'flex' : 'none'};
  justify-content: center;
  align-items: center;
  background: rgba(0, 0, 0, 0.5);
`;

const QBNameText = styled.div<{ $isMobile: boolean }>`
  position: absolute;
  font-size: ${props => props.$isMobile ? '48px' : '64px'};
  font-weight: 700;
  color: #ffffff;
  animation: ${props => props.$isMobile ? qbNameAnimationMobile : qbNameAnimationDesktop} 1250ms ease-out forwards;
  text-align: center;
  line-height: 1.1;
  text-shadow: 0 0 20px rgba(255, 255, 255, 0.8), 0 0 40px rgba(255, 255, 255, 0.6);
  -webkit-text-stroke: 1px #4CAF50;
  will-change: transform, opacity;
  top: 40%;
  left: 50%;
  transform: translate(-50%, -50%) translateY(${props => props.$isMobile ? '-100px' : '-120px'});
`;

const ScoreText = styled.div<{ $isMobile: boolean }>`
  position: absolute;
  font-size: ${props => props.$isMobile ? '120px' : '160px'};
  font-weight: 900;
  color: #4CAF50;
  animation: ${props => scoreAnimation(props.$isMobile)} 1250ms ease-out forwards,
             ${glow} 0.5s ease-in-out infinite;
  text-align: center;
  text-shadow: 0 0 20px rgba(76, 175, 80, 0.8), 0 0 40px rgba(76, 175, 80, 0.6);
  -webkit-text-stroke: 2px white;
  will-change: transform, opacity;
`;

interface ScoreDisplayProps {
  score: number;
  qbName?: string;
  onAnimationComplete: () => void;
}

const ScoreDisplay: React.FC<ScoreDisplayProps> = ({ 
  score, 
  qbName,
  onAnimationComplete
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const isMobile = useMediaQuery({ maxWidth: 768 });

  useEffect(() => {
    // Small delay before showing to prevent double animation
    const showTimer = setTimeout(() => {
      setIsVisible(true);
    }, 50);

    // Animation duration is now 1250ms
    const animationTimer = setTimeout(() => {
      setIsVisible(false);
      onAnimationComplete();
    }, 1250);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(animationTimer);
    };
  }, [score, onAnimationComplete]);

  return (
    <ScoreContainer $isVisible={isVisible}>
      {qbName && (
        <QBNameText $isMobile={isMobile}>{qbName}</QBNameText>
      )}
      <ScoreText $isMobile={isMobile}>+{score}</ScoreText>
    </ScoreContainer>
  );
};

export default ScoreDisplay; 