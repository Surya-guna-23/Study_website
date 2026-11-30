import React from 'react';
import Original from '@theme-original/Mermaid';
import ZoomableVisual from '@site/src/components/ZoomableVisual';

export default function Mermaid(props) {
  return <ZoomableVisual label="diagram"><Original {...props} /></ZoomableVisual>;
}