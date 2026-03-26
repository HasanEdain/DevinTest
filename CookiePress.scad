$fn=40;

hullDiameter = 80;
wallThickness = 10;
innerDiameter = hullDiameter - (wallThickness*2);
innerRadius = innerDiameter/2;
spineThickness = 3;

// Leaf shape parameters
leafLength = hullDiameter * 1.3;   // length of leaf (along Y axis)
leafWidth = hullDiameter * 0.65;   // max width of leaf (along X axis)

press();

module press(){
	difference(){
		outerShell();
		translate([0,0,-wallThickness]){
			innerShell();
		}
		translate([0,0,-0.001]){
			spine();
		}
	}
}

// 2D leaf outline using intersection of two offset circles
// Produces a pointed lens shape elongated along the Y axis
module leaf2D(l, w) {
	r = (l*l + w*w) / (4*w);
	d = (l*l - w*w) / (4*w);
	intersection() {
		translate([0, d]) circle(r=r);
		translate([0, -d]) circle(r=r);
	}
}

module spine(){
	// Central midrib vein along Y axis
	difference(){
		rotate([90,0,0]){
			cylinder(spineThickness, innerRadius, innerRadius, true);
		}
		translate([0,0,-innerRadius/2]){
			cube([innerDiameter, leafLength+10, innerRadius], true);
		}
	}
	// Side veins branching from the midrib
	numVeins = 5;
	veinSpan = leafLength * 0.6;
	for(i = [1:numVeins]){
		yPos = -veinSpan/2 + (i-1) * veinSpan / (numVeins-1);
		veinSize = sin(i * 180 / (numVeins+1)) * innerRadius * 0.65;
		translate([0, yPos, 0]){
			ridge(veinSize);
		}
	}
}

module ridge(radius){
	difference(){
		rotate([90,0,90]){
			cylinder(spineThickness,radius,radius,true);
		}
		translate([0,0,-radius/2]){
			cube([radius*2,radius*2,radius],true);
		}	
	}
}

module innerShell(){
	scale([0.8,0.8,0.8]){
		outerShell();
	}
}

module outerShell(){
	intersection(){
		// Half-sphere dome
		difference(){
			sphere(hullDiameter/2);
			translate([0,0,-hullDiameter/4]){
				cube([hullDiameter*2,hullDiameter*2,hullDiameter/2],true);
			}
		}
		// Clip dome to leaf outline
		linear_extrude(hullDiameter){
			leaf2D(leafLength, leafWidth);
		}
	}
}
