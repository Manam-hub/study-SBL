
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { BubbleData } from '../types';

interface BubbleChartProps {
  data: BubbleData[];
  width: number;
  height: number;
}

const BubbleChart: React.FC<BubbleChartProps> = ({ data, width, height }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const simulationRef = useRef<d3.Simulation<BubbleData, undefined> | null>(null);

  // Layout Constants
  const INPUT_AREA_HEIGHT = 220; // Height reserved for the input form
  const HEADER_HEIGHT = 80;      // Height reserved for the header
  
  // Calculate the visual center of the available space (between header and input)
  const visualCenterY = HEADER_HEIGHT + (height - INPUT_AREA_HEIGHT - HEADER_HEIGHT) / 2;

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    
    // 1. Setup Simulation
    if (!simulationRef.current) {
       simulationRef.current = d3.forceSimulation<BubbleData>()
        .force("charge", d3.forceManyBody().strength(15)) 
        .force("center", d3.forceCenter(width / 2, visualCenterY))
        .force("collide", d3.forceCollide().radius((d) => (d as BubbleData).size + 4).iterations(3))
        .force("y", d3.forceY(visualCenterY).strength(0.06)) // Pull towards visual center
        .force("x", d3.forceX(width / 2).strength(0.05));
    }

    const simulation = simulationRef.current;

    // Update dimensions & forces
    simulation.force("center", d3.forceCenter(width / 2, visualCenterY));
    simulation.force("x", d3.forceX(width / 2).strength(0.05));
    // Increase Y strength slightly to keep them lifted
    simulation.force("y", d3.forceY(visualCenterY).strength(0.06)); 
    simulation.force("collide", d3.forceCollide().radius((d) => (d as BubbleData).size + 4).iterations(3));

    // 2. Process Data (Clone to avoid mutating props/state directly)
    // We map the incoming read-only props to mutable objects for D3
    const mutableData = data.map(d => ({ ...d }));

    // Preserve positions from previous simulation tick to prevent jumping
    // since we are creating new object references every render
    const currentNodes = simulation.nodes();
    const nodeMap = new Map(currentNodes.map(n => [n.id, n] as [string, BubbleData]));
    
    mutableData.forEach(d => {
        const existing = nodeMap.get(d.id);
        if (existing) {
            d.x = existing.x;
            d.y = existing.y;
            d.vx = existing.vx;
            d.vy = existing.vy;
        }
    });

    // Update simulation nodes with our new mutable array
    simulation.nodes(mutableData);
    simulation.alpha(0.8).restart(); 

    // 3. Join Data
    const node = svg.selectAll<SVGGElement, BubbleData>(".bubble-node")
      .data(mutableData, (d) => d.id);

    // EXIT
    node.exit()
      .transition().duration(500)
      .style("opacity", 0)
      .attr("transform", (d: any) => `translate(${d.x}, -100)`) 
      .remove();

    // ENTER
    const nodeEnter = node.enter()
      .append("g")
      .attr("class", "bubble-node")
      // Start from bottom center, below view or preserve if it had coordinates
      .attr("transform", (d) => `translate(${d.x || width / 2}, ${d.y || height + 100})`)
      .call(d3.drag<SVGGElement, BubbleData>()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended)
      );

    // Enter - Circle
    nodeEnter.append("circle")
      .attr("r", 0)
      .attr("fill", (d) => d.color)
      .attr("fill-opacity", 0.95)
      .attr("stroke", "#fff")
      .attr("stroke-width", 3)
      .style("cursor", "grab")
      .style("filter", "drop-shadow(0px 4px 8px rgba(0,0,0,0.15))");

    // Enter - ForeignObject for HTML content
    nodeEnter.append("foreignObject")
      .style("pointer-events", "none")
      .attr("width", 1)
      .attr("height", 1);

    // MERGE (Update + Enter)
    const nodeMerge = node.merge(nodeEnter);

    // Update Circle Size & Color
    nodeMerge.select("circle")
      .transition().duration(500).ease(d3.easeCubicOut)
      .attr("r", (d) => d.size)
      .attr("fill", (d) => d.color);

    // Update Text/Content
    nodeMerge.select("foreignObject")
      .attr("x", (d) => -d.size)
      .attr("y", (d) => -d.size)
      .attr("width", (d) => d.size * 2)
      .attr("height", (d) => d.size * 2)
      .html((d) => {
        // Calculate word frequencies from the items array
        const counts: Record<string, number> = {};
        d.items.forEach(item => {
            const key = item.trim();
            counts[key] = (counts[key] || 0) + 1;
        });
        
        // Convert to array and sort by frequency
        const sortedItems = Object.entries(counts).sort((a, b) => b[1] - a[1]);

        const itemsHtml = sortedItems.map(([text, count]) => {
            // Dynamic font size calculation
            const baseFontSize = Math.max(11, d.size / 7); 
            const growthFactor = 1 + (Math.log(count) * 0.4); 
            const fontSize = baseFontSize * growthFactor;
            const fontWeight = count > 1 ? 700 : 400;
            
            const finalSize = Math.min(fontSize, d.size / 2.5);

            return `<span style="
                font-size: ${finalSize.toFixed(1)}px;
                font-weight: ${fontWeight};
                margin: 2px 4px;
                display: inline-block;
                line-height: 1.1;
                opacity: ${0.85 + (Math.min(count, 5) * 0.03)};
                text-shadow: 0 1px 2px rgba(0,0,0,0.15);
            ">${text}</span>`;
        }).join("");
        
        return `
          <div style="
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            height: 100%;
            width: 100%;
            text-align: center;
            color: #fff;
            font-family: 'Rubik', sans-serif;
            padding: ${d.size * 0.15}px;
            box-sizing: border-box;
            overflow: hidden;
          ">
            <!-- Category Header -->
            <div style="
              font-size: ${Math.max(10, d.size / 8)}px;
              text-transform: uppercase;
              opacity: 0.85;
              margin-bottom: ${d.size * 0.05}px;
              font-weight: 900;
              border-bottom: 1px solid rgba(255,255,255,0.4);
              padding-bottom: 2px;
              width: fit-content;
              max-width: 85%;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            ">${d.text}</div>

            <!-- Word Cloud Content -->
            <div style="
               display: flex;
               flex-wrap: wrap;
               justify-content: center;
               align-items: center;
               align-content: center;
               width: 100%;
               flex: 1;
               overflow: hidden; 
            ">
               ${itemsHtml}
            </div>
          </div>
        `;
      });

    // 4. Tick Function
    simulation.on("tick", () => {
      // Soft Floor: Push bubbles up if they enter the input area
      mutableData.forEach(d => {
          const floorLimit = height - INPUT_AREA_HEIGHT;
          // Use radius to determine if bottom edge is overlapping
          if ((d.y || 0) + d.size > floorLimit) {
              // Apply upward velocity relative to depth of penetration
              // This allows them to fly in from bottom (high velocity) but prevents settling there
              d.vy = (d.vy || 0) - 0.5; 
          }
      });

      nodeMerge.attr("transform", (d) => `translate(${d.x},${d.y})`);
    });

    // Drag functions
    function dragstarted(event: any, d: BubbleData) {
      if (!event.active) simulation?.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event: any, d: BubbleData) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event: any, d: BubbleData) {
      if (!event.active) simulation?.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    // Cleanup
    return () => {
      simulation.stop();
    };
  }, [data, width, height]); 

  return (
    <svg 
      ref={svgRef} 
      width={width} 
      height={height} 
      className="absolute top-0 left-0 w-full h-full z-0 pointer-events-auto"
      style={{ overflow: 'visible' }}
    />
  );
};

export default BubbleChart;
