const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

interface ClassAverage {
  classroom_id: string
  classroom_name: string
  school_id: string
  average_score: number
  total_students: number
  total_assignments: number
  calculated_at: string
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    // Get Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase environment variables')
    }

    // MongoDB connection (you'll need to set this up in your Edge Function environment)
    const mongoUrl = Deno.env.get('MONGODB_URL')
    if (!mongoUrl) {
      throw new Error('MongoDB URL not configured')
    }

    // Fetch class averages from Supabase
    const query = `
      SELECT 
        c.id as classroom_id,
        c.name as classroom_name,
        c.school_id,
        AVG(p.score) as average_score,
        COUNT(DISTINCT p.student_id) as total_students,
        COUNT(p.id) as total_assignments
      FROM classrooms c
      LEFT JOIN progress p ON c.id = p.classroom_id
      GROUP BY c.id, c.name, c.school_id
      HAVING COUNT(p.id) > 0
    `

    const supabaseResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/get_class_averages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'Content-Type': 'application/json',
        'apikey': supabaseServiceKey
      },
      body: JSON.stringify({ query })
    })

    if (!supabaseResponse.ok) {
      // Fallback: Direct query to progress table
      const progressResponse = await fetch(`${supabaseUrl}/rest/v1/progress?select=*,classroom:classrooms(id,name,school_id)`, {
        headers: {
          'Authorization': `Bearer ${supabaseServiceKey}`,
          'Content-Type': 'application/json',
          'apikey': supabaseServiceKey
        }
      })

      if (!progressResponse.ok) {
        throw new Error('Failed to fetch progress data')
      }

      const progressData = await progressResponse.json()
      
      // Calculate averages manually
      const classroomStats = new Map()
      
      progressData.forEach((record: any) => {
        const classroomId = record.classroom.id
        if (!classroomStats.has(classroomId)) {
          classroomStats.set(classroomId, {
            classroom_id: classroomId,
            classroom_name: record.classroom.name,
            school_id: record.classroom.school_id,
            scores: [],
            students: new Set()
          })
        }
        
        const stats = classroomStats.get(classroomId)
        stats.scores.push(record.score)
        stats.students.add(record.student_id)
      })

      const classAverages: ClassAverage[] = Array.from(classroomStats.values()).map(stats => ({
        classroom_id: stats.classroom_id,
        classroom_name: stats.classroom_name,
        school_id: stats.school_id,
        average_score: Math.round(stats.scores.reduce((a: number, b: number) => a + b, 0) / stats.scores.length),
        total_students: stats.students.size,
        total_assignments: stats.scores.length,
        calculated_at: new Date().toISOString()
      }))

      // Store in MongoDB (simplified - you'd use actual MongoDB driver)
      const mongoResponse = await fetch(mongoUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          collection: 'class_averages',
          data: classAverages,
          timestamp: new Date().toISOString()
        })
      })

      const response = {
        success: true,
        message: 'Class averages calculated and stored successfully',
        data: classAverages,
        mongodb_stored: mongoResponse.ok
      }

      return new Response(
        JSON.stringify(response),
        {
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders,
          },
        },
      )
    }

    const averagesData = await supabaseResponse.json()
    
    return new Response(
      JSON.stringify({
        success: true,
        data: averagesData
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders,
        },
      },
    )

  } catch (error) {
    console.error('Error calculating class averages:', error)
    
    return new Response(
      JSON.stringify({
        error: error.message,
        success: false
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders,
        },
      },
    )
  }
})