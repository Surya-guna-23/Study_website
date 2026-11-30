import React from 'react';
import Original from '@theme-original/MDXComponents/Img';
import ZoomableVisual from '@site/src/components/ZoomableVisual';

export default function Img(props) {
  return <ZoomableVisual inline label={props.alt || 'image'}><Original {...props} /></ZoomableVisual>;
}